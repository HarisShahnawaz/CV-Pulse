import { AppError } from '../middleware/error.js';
import { Resume } from '../models/Resume.js';
import { ScoreReport } from '../models/ScoreReport.js';
import { logActivity } from '../services/activityLog.js';
import { hashProfile, hashText, scoreResume } from '../services/scoring.js';

export async function runScoreForResume(req, res, next) {
  try {
    const resume = await Resume.findOne({
      _id: req.params.resumeId,
      userId: req.user._id,
    }).select('+rawText');

    if (!resume) {
      throw new AppError(404, 'Resume not found', 'NOT_FOUND');
    }

    const targetRole =
      req.body?.targetRole?.trim() ||
      req.user.targetRole?.trim() ||
      'Software Engineer (Fresher)';

    const textHash = hashText(resume.rawText);
    const profileHash = hashProfile(req.user, targetRole);

    const cachedReport = await ScoreReport.findOne({
      userId: req.user._id,
      resumeId: resume._id,
      targetRole,
      textHash,
      profileHash,
    }).sort({ createdAt: -1 });

    if (cachedReport) {
      return res.json({ report: cachedReport, cached: true });
    }

    const result = await scoreResume({
      user: req.user,
      resume,
      targetRole,
    });

    const report = await ScoreReport.create({
      userId: req.user._id,
      resumeId: resume._id,
      targetRole: result.targetRole,
      textHash,
      profileHash,
      overall: result.overall,
      breakdown: result.breakdown,
      strengths: result.strengths,
      gaps: result.gaps,
      fixes: result.fixes,
      modelUsed: result.modelUsed,
    });

    await logActivity({
      type: 'cv_score',
      user: req.user,
      result: 'success',
      meta: { targetRole: result.targetRole, overall: result.overall },
    });

    return res.status(201).json({ report, cached: false });
  } catch (err) {
    next(err);
  }
}

export async function getLatestScore(req, res, next) {
  try {
    const primaryResume =
      (await Resume.findOne({ userId: req.user._id, isPrimary: true })) ||
      (await Resume.findOne({ userId: req.user._id }).sort({ createdAt: -1 }));

    if (!primaryResume) {
      return res.json({ report: null, resume: null });
    }

    const report = await ScoreReport.findOne({
      userId: req.user._id,
      resumeId: primaryResume._id,
    }).sort({ createdAt: -1 });

    return res.json({ report: report || null, resume: primaryResume });
  } catch (err) {
    next(err);
  }
}
