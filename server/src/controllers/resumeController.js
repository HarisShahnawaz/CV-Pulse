import fsPromises from 'node:fs/promises';
import { AppError } from '../middleware/error.js';
import { safeRemoveFile, validateMagicBytesBuffer } from '../middleware/upload.js';
import { Resume } from '../models/Resume.js';
import { ScoreReport } from '../models/ScoreReport.js';
import {
  buildFixContext,
  buildPlainTextCv,
  generateAtsDocxBuffer,
  generateAtsPdfBuffer,
  rewriteCvWithAI,
} from '../services/cvFixer.js';
import {
  deleteFromGridFS,
  readBufferFromGridFS,
  uploadBufferToGridFS,
} from '../services/gridfs.js';
import { logActivity } from '../services/activityLog.js';
import { extractTextFromBuffer, parseResumeWithAI } from '../services/resumeParser.js';
import { hashProfile, hashText, scoreResume } from '../services/scoring.js';

export async function uploadResume(req, res, next) {
  let gridFsFileId = null;
  try {
    if (!req.file || !req.file.buffer) {
      throw new AppError(400, 'Please select a PDF or DOCX file to upload.', 'FILE_REQUIRED');
    }

    const validSignature = validateMagicBytesBuffer(
      req.file.buffer,
      req.file.mimetype
    );
    if (!validSignature) {
      throw new AppError(
        400,
        'File contents do not match a valid PDF or DOCX signature.',
        'INVALID_FILE_SIGNATURE'
      );
    }

    const rawText = await extractTextFromBuffer(
      req.file.buffer,
      req.file.mimetype
    );
    const parsed = await parseResumeWithAI(rawText);

    gridFsFileId = await uploadBufferToGridFS({
      buffer: req.file.buffer,
      filename: req.file.originalname,
      mimeType: req.file.mimetype,
      userId: req.user._id,
    });

    const existingCount = await Resume.countDocuments({ userId: req.user._id });
    const resume = await Resume.create({
      userId: req.user._id,
      filename: req.file.originalname,
      mimeType: req.file.mimetype,
      gridFsFileId,
      rawText,
      parsed,
      isPrimary: existingCount === 0,
    });

    await logActivity({
      type: 'cv_upload',
      user: req.user,
      result: 'success',
      meta: { filename: req.file.originalname, mimeType: req.file.mimetype },
    });

    res.status(201).json({ resume });
  } catch (err) {
    await deleteFromGridFS(gridFsFileId);
    next(err);
  }
}

export async function listResumes(req, res, next) {
  try {
    const resumes = await Resume.find({ userId: req.user._id }).sort({
      isPrimary: -1,
      createdAt: -1,
    });
    res.json({ resumes });
  } catch (err) {
    next(err);
  }
}

export async function setPrimaryResume(req, res, next) {
  try {
    const target = await Resume.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!target) {
      throw new AppError(404, 'Resume not found', 'NOT_FOUND');
    }

    await Resume.updateMany(
      { userId: req.user._id, _id: { $ne: target._id } },
      { $set: { isPrimary: false } }
    );
    target.isPrimary = true;
    await target.save();

    res.json({ resume: target });
  } catch (err) {
    next(err);
  }
}

export async function deleteResume(req, res, next) {
  try {
    const target = await Resume.findOne({
      _id: req.params.id,
      userId: req.user._id,
    }).select('+gridFsFileId +filePath');

    if (!target) {
      throw new AppError(404, 'Resume not found', 'NOT_FOUND');
    }

    const wasPrimary = target.isPrimary;
    const gridFsFileId = target.gridFsFileId;
    const filePath = target.filePath;
    await target.deleteOne();
    await ScoreReport.deleteMany({ resumeId: target._id, userId: req.user._id });
    await Promise.all([
      deleteFromGridFS(gridFsFileId),
      safeRemoveFile(filePath),
    ]);

    let promotedId = null;
    if (wasPrimary) {
      const nextResume = await Resume.findOne({ userId: req.user._id }).sort({
        createdAt: -1,
      });
      if (nextResume) {
        nextResume.isPrimary = true;
        await nextResume.save();
        promotedId = nextResume._id;
      }
    }

    res.json({ message: 'Resume deleted', promotedId });
  } catch (err) {
    next(err);
  }
}

export async function getFixContext(req, res, next) {
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      userId: req.user._id,
    }).select('+rawText');

    if (!resume) {
      throw new AppError(404, 'Resume not found', 'NOT_FOUND');
    }

    const report = await ScoreReport.findOne({
      userId: req.user._id,
      resumeId: resume._id,
    }).sort({ createdAt: -1 });

    const context = buildFixContext({
      user: req.user,
      resume,
      report,
    });

    res.json({
      resume,
      report: report || null,
      ...context,
    });
  } catch (err) {
    next(err);
  }
}

export async function previewFixedCv(req, res, next) {
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      userId: req.user._id,
    }).select('+rawText');

    if (!resume) {
      throw new AppError(404, 'Resume not found', 'NOT_FOUND');
    }

    const report = await ScoreReport.findOne({
      userId: req.user._id,
      resumeId: resume._id,
    }).sort({ createdAt: -1 });

    const { before, after } = await rewriteCvWithAI({
      user: req.user,
      resume,
      report,
      targetRole: req.body?.targetRole,
      missingDetails: req.body?.missingDetails || {},
      confirmedSkills: req.body?.confirmedSkills || [],
    });

    res.json({ before, after });
  } catch (err) {
    next(err);
  }
}

export async function applyFixedCv(req, res, next) {
  let gridFsFileId = null;
  try {
    const originalResume = await Resume.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    if (!originalResume) {
      throw new AppError(404, 'Resume not found', 'NOT_FOUND');
    }

    const oldReport = await ScoreReport.findOne({
      userId: req.user._id,
      resumeId: originalResume._id,
    }).sort({ createdAt: -1 });

    const editedCv = req.body.cv;
    const role =
      req.body.targetRole?.trim() ||
      oldReport?.targetRole ||
      req.user.targetRole?.trim() ||
      'Software Engineer (Fresher)';

    const pdfBuffer = await generateAtsPdfBuffer({
      user: req.user,
      cv: editedCv,
    });
    const rawText = buildPlainTextCv({ user: req.user, cv: editedCv });

    const baseName = originalResume.filename.replace(/\.(pdf|docx)$/i, '');
    const newFilename = `${baseName}-fixed.pdf`;

    gridFsFileId = await uploadBufferToGridFS({
      buffer: pdfBuffer,
      filename: newFilename,
      mimeType: 'application/pdf',
      userId: req.user._id,
    });

    const newResume = await Resume.create({
      userId: req.user._id,
      filename: newFilename,
      mimeType: 'application/pdf',
      gridFsFileId,
      rawText,
      parsed: editedCv,
      isPrimary: false,
    });

    const scored = await scoreResume({
      user: req.user,
      resume: newResume,
      targetRole: role,
    });

    const newReport = await ScoreReport.create({
      userId: req.user._id,
      resumeId: newResume._id,
      targetRole: scored.targetRole,
      textHash: hashText(rawText),
      profileHash: hashProfile(req.user, role),
      overall: scored.overall,
      breakdown: scored.breakdown,
      strengths: scored.strengths,
      gaps: scored.gaps,
      fixes: scored.fixes,
      modelUsed: scored.modelUsed,
    });

    res.status(201).json({
      newResume,
      oldReport: oldReport || null,
      newReport,
    });
  } catch (err) {
    await deleteFromGridFS(gridFsFileId);
    next(err);
  }
}

export async function downloadResume(req, res, next) {
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      userId: req.user._id,
    }).select('+gridFsFileId +filePath');

    if (!resume) {
      throw new AppError(404, 'Resume not found', 'NOT_FOUND');
    }

    const format = req.query.format === 'docx' ? 'docx' : 'pdf';
    const baseName = resume.filename
      .replace(/\.(pdf|docx)$/i, '')
      .replace(/[^a-zA-Z0-9._-]/g, '_');

    if (format === 'docx') {
      const buffer = await generateAtsDocxBuffer({
        user: req.user,
        cv: resume.parsed || {},
      });
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${baseName}.docx"`
      );
      return res.send(buffer);
    }

    if (resume.mimeType === 'application/pdf') {
      let buffer = null;
      if (resume.gridFsFileId) {
        buffer = await readBufferFromGridFS(resume.gridFsFileId);
      } else if (resume.filePath) {
        buffer = await fsPromises.readFile(resume.filePath);
      }
      if (buffer) {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="${baseName}.pdf"`
        );
        return res.send(buffer);
      }
    }

    const buffer = await generateAtsPdfBuffer({
      user: req.user,
      cv: resume.parsed || {},
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${baseName}.pdf"`
    );
    return res.send(buffer);
  } catch (err) {
    next(err);
  }
}
