import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listAdminHistory } from '../src/controllers/adminController.js';
import { deleteMyAccount } from '../src/controllers/userController.js';
import { ActivityLog } from '../src/models/ActivityLog.js';
import { Application } from '../src/models/Application.js';
import { Contact } from '../src/models/Contact.js';
import { Feedback } from '../src/models/Feedback.js';
import { Resume } from '../src/models/Resume.js';
import { ScoreReport } from '../src/models/ScoreReport.js';
import { User } from '../src/models/User.js';
import { logActivity, sanitizeLogMeta } from '../src/services/activityLog.js';

describe('Phase 2: activity history & privacy scrubbing', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('strips sensitive fields (CV text, cover letters, tokens, passwords) from log metadata', async () => {
    const createSpy = vi.spyOn(ActivityLog, 'create').mockResolvedValue({});

    const cleaned = sanitizeLogMeta({
      filename: 'my-cv.pdf',
      rawText: 'SECRET CV TEXT',
      coverLetter: 'SECRET COVER LETTER',
      refreshTokenEnc: 'SECRET_ENC',
      token: 'SECRET_JWT',
      password: 'SECRET_PASSWORD',
    });

    expect(cleaned).toEqual({ filename: 'my-cv.pdf' });

    await logActivity({
      type: 'cv_upload',
      user: { _id: 'u1', email: 'user@example.com' },
      meta: { filename: 'my-cv.pdf', rawText: 'SHOULD NOT BE LOGGED' },
    });

    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'cv_upload',
        meta: { filename: 'my-cv.pdf' },
      })
    );
  });

  it('configures a 90-day TTL index on ActivityLog.createdAt', () => {
    const indexes = ActivityLog.schema.indexes();
    const ttl = indexes.find(([, opts]) => opts?.expireAfterSeconds !== undefined);
    expect(ttl).toBeDefined();
    expect(ttl[1].expireAfterSeconds).toBe(90 * 24 * 60 * 60);
  });

  it('filters history by user, type, and date range', async () => {
    const findChain = {
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([]),
    };
    const findSpy = vi.spyOn(ActivityLog, 'find').mockReturnValue(findChain);
    vi.spyOn(ActivityLog, 'countDocuments').mockResolvedValue(0);

    const res = { json: vi.fn() };
    const next = vi.fn();

    await listAdminHistory(
      {
        query: {
          user: 'ayesha',
          type: 'email_sent',
          from: '2026-12-01',
          to: '2026-12-31',
          page: 1,
          limit: 25,
        },
      },
      res,
      next
    );

    expect(next).not.toHaveBeenCalled();
    expect(findSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'email_sent',
        userEmail: expect.any(RegExp),
        createdAt: expect.objectContaining({
          $gte: expect.any(Date),
          $lte: expect.any(Date),
        }),
      })
    );
  });

  it('scrubs personal data from ActivityLog and Contact.reports when user deletes account', async () => {
    vi.spyOn(User, 'findById').mockReturnValue({
      select: vi.fn().mockResolvedValue({ _id: 'u1', gmail: {} }),
    });
    vi.spyOn(Resume, 'find').mockReturnValue({
      select: vi.fn().mockResolvedValue([]),
    });
    vi.spyOn(Application, 'deleteMany').mockResolvedValue({});
    vi.spyOn(ScoreReport, 'deleteMany').mockResolvedValue({});
    vi.spyOn(Resume, 'deleteMany').mockResolvedValue({});
    const logScrubSpy = vi.spyOn(ActivityLog, 'updateMany').mockResolvedValue({});
    const feedbackScrubSpy = vi.spyOn(Feedback, 'updateMany').mockResolvedValue({});
    const contactScrubSpy = vi.spyOn(Contact, 'updateMany').mockResolvedValue({});
    vi.spyOn(User, 'deleteOne').mockResolvedValue({});

    const res = { clearCookie: vi.fn(), json: vi.fn() };
    const next = vi.fn();

    await deleteMyAccount({ user: { _id: 'u1' } }, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(logScrubSpy).toHaveBeenCalledWith(
      { userId: 'u1' },
      { $unset: { userId: 1 }, $set: { userEmail: '' } }
    );
    expect(feedbackScrubSpy).toHaveBeenCalledWith(
      { userId: 'u1' },
      { $unset: { userId: 1 }, $set: { userEmail: '' } }
    );
    expect(contactScrubSpy).toHaveBeenCalledWith(
      { 'reports.userId': 'u1' },
      { $pull: { reports: { userId: 'u1' } } }
    );
  });
});
