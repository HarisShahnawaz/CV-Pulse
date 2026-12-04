import { AppError } from '../middleware/error.js';
import { safeRemoveFile, validateMagicBytes } from '../middleware/upload.js';
import { Resume } from '../models/Resume.js';
import { ScoreReport } from '../models/ScoreReport.js';
import { extractTextFromFile, parseResumeWithAI } from '../services/resumeParser.js';

export async function uploadResume(req, res, next) {
  const filePath = req.file?.path;
  try {
    if (!req.file) {
      throw new AppError(400, 'Please select a PDF or DOCX file to upload.', 'FILE_REQUIRED');
    }

    const validSignature = await validateMagicBytes(filePath, req.file.mimetype);
    if (!validSignature) {
      await safeRemoveFile(filePath);
      throw new AppError(
        400,
        'File contents do not match a valid PDF or DOCX signature.',
        'INVALID_FILE_SIGNATURE'
      );
    }

    const rawText = await extractTextFromFile(filePath, req.file.mimetype);
    const parsed = await parseResumeWithAI(rawText);

    const existingCount = await Resume.countDocuments({ userId: req.user._id });
    const resume = await Resume.create({
      userId: req.user._id,
      filename: req.file.originalname,
      mimeType: req.file.mimetype,
      filePath,
      rawText,
      parsed,
      isPrimary: existingCount === 0,
    });

    res.status(201).json({ resume });
  } catch (err) {
    await safeRemoveFile(filePath);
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
    }).select('+filePath');

    if (!target) {
      throw new AppError(404, 'Resume not found', 'NOT_FOUND');
    }

    const wasPrimary = target.isPrimary;
    const filePath = target.filePath;
    await target.deleteOne();
    await ScoreReport.deleteMany({ resumeId: target._id, userId: req.user._id });
    await safeRemoveFile(filePath);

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
