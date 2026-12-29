import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAdminTraffic } from '../src/controllers/adminController.js';
import { serializeUser } from '../src/middleware/admin.js';
import { ActivityLog } from '../src/models/ActivityLog.js';
import { Application } from '../src/models/Application.js';
import { DailyTraffic } from '../src/models/DailyTraffic.js';
import { User } from '../src/models/User.js';
import {
  IP_RETENTION_DAYS,
  logActivity,
  scrubExpiredIps,
} from '../src/services/activityLog.js';
import { parseUserAgent } from '../src/utils/userAgent.js';

describe('device info detection, traffic breakdown, and 30-day retention', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('parses User-Agent into coarse deviceType, os, and browser without keeping raw string', () => {
    expect(
      parseUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36'
      )
    ).toEqual({ deviceType: 'desktop', os: 'Windows', browser: 'Chrome' });

    expect(
      parseUserAgent(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1'
      )
    ).toEqual({ deviceType: 'mobile', os: 'iOS', browser: 'Safari' });

    expect(
      parseUserAgent(
        'Mozilla/5.0 (Linux; Android 13; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Edg/124.0.0.0 Safari/537.36'
      )
    ).toEqual({ deviceType: 'tablet', os: 'Android', browser: 'Edge' });
  });

  it('stores coarse device info on security events and omits it on non-security events', async () => {
    const createSpy = vi.spyOn(ActivityLog, 'create').mockResolvedValue({});
    const req = {
      headers: {
        'user-agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Firefox/126.0',
      },
    };

    await logActivity({
      type: 'login',
      user: { _id: 'u1', email: 'user@example.com' },
      req,
    });
    expect(createSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({
        device: { deviceType: 'desktop', os: 'Windows', browser: 'Firefox' },
      })
    );

    await logActivity({
      type: 'cv_upload',
      user: { _id: 'u1', email: 'user@example.com' },
      req,
    });
    const lastDoc = createSpy.mock.calls.at(-1)[0];
    expect(lastDoc.device).toBeUndefined();
  });

  it('hides lastLoginDevice from regular serializeUser and includes it only for super admin view', () => {
    const user = {
      _id: 'u1',
      email: 'user@example.com',
      lastLoginDevice: { deviceType: 'mobile', os: 'Android', browser: 'Chrome' },
    };

    expect(serializeUser(user).lastLoginDevice).toBeUndefined();
    expect(
      serializeUser(user, { includeSecurityDevice: true }).lastLoginDevice
    ).toEqual({ deviceType: 'mobile', os: 'Android', browser: 'Chrome' });
  });

  it('aggregates anonymous device, OS, and browser breakdowns in getAdminTraffic', async () => {
    const today = new Date().toISOString().slice(0, 10);
    vi.spyOn(DailyTraffic, 'find').mockReturnValue({
      lean: vi.fn().mockResolvedValue([
        {
          date: today,
          pageViews: 10,
          uniqueVisitors: 4,
          deviceCounts: { desktop: 7, mobile: 3 },
          osCounts: { Windows: 7, Android: 3 },
          browserCounts: { Chrome: 8, Firefox: 2 },
        },
      ]),
    });
    vi.spyOn(User, 'aggregate')
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);
    vi.spyOn(Application, 'aggregate').mockResolvedValueOnce([]);

    const res = { json: vi.fn() };
    await getAdminTraffic({ query: { days: 7 } }, res, vi.fn());

    const payload = res.json.mock.calls[0][0];
    expect(payload.deviceBreakdown).toEqual([
      { name: 'desktop', count: 7 },
      { name: 'mobile', count: 3 },
    ]);
    expect(payload.osBreakdown).toEqual([
      { name: 'Windows', count: 7 },
      { name: 'Android', count: 3 },
    ]);
    expect(payload.browserBreakdown).toEqual([
      { name: 'Chrome', count: 8 },
      { name: 'Firefox', count: 2 },
    ]);
  });

  it('deletes device info from ActivityLog and User.lastLoginDevice after 30 days', async () => {
    const logSpy = vi.spyOn(ActivityLog, 'updateMany').mockResolvedValue({});
    const userSpy = vi.spyOn(User, 'updateMany').mockResolvedValue({});
    const now = new Date('2026-12-29T00:00:00Z');
    await scrubExpiredIps(now);

    const cutoff = new Date(
      now.getTime() - IP_RETENTION_DAYS * 24 * 60 * 60 * 1000
    );
    expect(logSpy).toHaveBeenCalledWith(
      {
        $or: [{ ipAddress: { $exists: true } }, { device: { $exists: true } }],
        createdAt: { $lt: cutoff },
      },
      { $unset: { ipAddress: 1, device: 1 } }
    );
    expect(userSpy).toHaveBeenCalledWith(
      { 'lastLoginDevice.at': { $lt: cutoff } },
      { $unset: { lastLoginDevice: 1 } }
    );
  });
});
