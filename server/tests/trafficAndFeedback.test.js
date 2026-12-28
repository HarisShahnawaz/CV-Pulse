import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getAdminTraffic,
  listAdminFeedback,
  resolveAdminFeedback,
} from '../src/controllers/adminController.js';
import { ActivityLog } from '../src/models/ActivityLog.js';
import { Application } from '../src/models/Application.js';
import { DailyTraffic } from '../src/models/DailyTraffic.js';
import { Feedback } from '../src/models/Feedback.js';
import { User } from '../src/models/User.js';

describe('Phase 3 & 4: anonymous traffic & feedback moderation', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(ActivityLog, 'create').mockResolvedValue({});
  });

  it('DailyTraffic schema stores no IP address fields', () => {
    const paths = Object.keys(DailyTraffic.schema.paths);
    expect(paths.some((p) => /ip/i.test(p))).toBe(false);
    expect(paths).toContain('date');
    expect(paths).toContain('pageViews');
    expect(paths).toContain('uniqueVisitors');
  });

  it('getAdminTraffic returns 7 or 30 day series and totals', async () => {
    const today = new Date().toISOString().slice(0, 10);
    vi.spyOn(DailyTraffic, 'find').mockReturnValue({
      lean: vi.fn().mockResolvedValue([
        { date: today, pageViews: 12, uniqueVisitors: 5 },
      ]),
    });
    vi.spyOn(User, 'aggregate')
      .mockResolvedValueOnce([{ _id: today, count: 2 }])
      .mockResolvedValueOnce([{ _id: today, count: 4 }]);
    vi.spyOn(Application, 'aggregate').mockResolvedValueOnce([
      { _id: today, count: 3 },
    ]);

    const res = { json: vi.fn() };
    const next = vi.fn();
    await getAdminTraffic({ query: { days: 7 } }, res, next);

    expect(next).not.toHaveBeenCalled();
    const payload = res.json.mock.calls[0][0];
    expect(payload.days).toBe(7);
    expect(payload.series).toHaveLength(7);
    expect(payload.totals).toEqual({
      pageViews: 12,
      visitors: 5,
      signups: 2,
      activeUsers: 4,
      emailsSent: 3,
    });
  });

  it('listAdminFeedback filters by status and resolveAdminFeedback marks resolved', async () => {
    const findChain = {
      populate: vi.fn().mockReturnThis(),
      sort: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([]),
    };
    const findSpy = vi.spyOn(Feedback, 'find').mockReturnValue(findChain);

    const res = { json: vi.fn() };
    const next = vi.fn();
    await listAdminFeedback({ query: { status: 'open', q: '' } }, res, next);
    expect(findSpy).toHaveBeenCalledWith({ status: 'open' });

    const doc = {
      _id: 'fb1',
      status: 'open',
      save: vi.fn().mockResolvedValue(true),
    };
    vi.spyOn(Feedback, 'findById').mockResolvedValue(doc);
    await resolveAdminFeedback(
      { params: { id: 'fb1' }, user: { _id: 'mod1', email: 'mod@test.com' } },
      res,
      next
    );
    expect(doc.status).toBe('resolved');
    expect(doc.resolvedAt).toBeInstanceOf(Date);
  });
});
