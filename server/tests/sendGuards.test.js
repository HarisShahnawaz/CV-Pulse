import { Resolver } from 'node:dns/promises';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sendApplication } from '../src/controllers/applicationController.js';
import { ActivityLog } from '../src/models/ActivityLog.js';
import { Application } from '../src/models/Application.js';
import { Contact } from '../src/models/Contact.js';
import { Resume } from '../src/models/Resume.js';
import { User } from '../src/models/User.js';
import {
  checkSendPreconditions,
  getRemainingQuota,
  isBounceErrorMessage,
  isWithinCooldown,
  releaseDailyQuota,
  reserveDailyQuota,
  todayUtcKey,
  validateRecipientMx,
} from '../src/services/sendGuards.js';

describe('send guard rules', () => {
  const now = new Date('2026-12-04T12:00:00Z');
  const today = todayUtcKey(now);

  it('calculates remaining daily quota and resets on a new UTC date', () => {
    expect(getRemainingQuota({ date: today, count: 10 }, 15, now)).toEqual({
      used: 10,
      limit: 15,
      remaining: 5,
      date: today,
    });

    expect(
      getRemainingQuota({ date: '2026-12-03', count: 15 }, 15, now)
    ).toEqual({
      used: 0,
      limit: 15,
      remaining: 15,
      date: today,
    });
  });

  it('enforces 30-day cooldown accurately', () => {
    const tenDaysAgo = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000);
    const thirtyOneDaysAgo = new Date(now.getTime() - 31 * 24 * 60 * 60 * 1000);

    expect(isWithinCooldown(tenDaysAgo, now, 30)).toBe(true);
    expect(isWithinCooldown(thirtyOneDaysAgo, now, 30)).toBe(false);
    expect(isWithinCooldown(null, now, 30)).toBe(false);
  });

  it('identifies bounce-like SMTP/Gmail errors', () => {
    expect(isBounceErrorMessage('550 5.1.1 User unknown')).toBe(true);
    expect(isBounceErrorMessage('Address not found at domain')).toBe(true);
    expect(isBounceErrorMessage('Temporary network timeout')).toBe(false);
  });

  it('blocks sending when Gmail is disconnected', () => {
    expect(() =>
      checkSendPreconditions({
        user: { gmail: { connected: false } },
        application: { status: 'draft' },
        contact: { status: 'active', hrEmail: 'hr@acme.com' },
        now,
      })
    ).toThrow(/connect your Gmail/i);
  });

  it('blocks sending to opted-out or bounced contacts', () => {
    const user = {
      gmail: { connected: true, refreshTokenEnc: 'enc' },
      sendQuota: { date: today, count: 0 },
    };

    expect(() =>
      checkSendPreconditions({
        user,
        application: { status: 'draft' },
        contact: { status: 'opted_out', hrEmail: 'hr@acme.com' },
        now,
      })
    ).toThrow(/opted out/i);

    expect(() =>
      checkSendPreconditions({
        user,
        application: { status: 'draft' },
        contact: { status: 'bounced', hrEmail: 'hr@acme.com' },
        now,
      })
    ).toThrow(/bounced/i);
  });

  it('blocks sending when daily limit of 15 is reached', () => {
    expect(() =>
      checkSendPreconditions({
        user: {
          gmail: { connected: true, refreshTokenEnc: 'enc' },
          sendQuota: { date: today, count: 15 },
        },
        application: { status: 'draft' },
        contact: { status: 'active', hrEmail: 'hr@acme.com' },
        dailyLimit: 15,
        now,
      })
    ).toThrow(/Daily send limit/i);
  });

  it('blocks sending within 30-day HR cooldown', () => {
    expect(() =>
      checkSendPreconditions({
        user: {
          gmail: { connected: true, refreshTokenEnc: 'enc' },
          sendQuota: { date: today, count: 2 },
        },
        application: { status: 'draft' },
        contact: { status: 'active', hrEmail: 'hr@acme.com' },
        recentSentToSameHr: {
          sentAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
        },
        dailyLimit: 15,
        now,
      })
    ).toThrow(/30 days/i);
  });

  it('allows sending when all preconditions pass', () => {
    const quota = checkSendPreconditions({
      user: {
        gmail: { connected: true, refreshTokenEnc: 'enc' },
        sendQuota: { date: today, count: 2 },
      },
      application: { status: 'draft' },
      contact: { status: 'active', hrEmail: 'hr@acme.com' },
      recentSentToSameHr: null,
      dailyLimit: 15,
      now,
    });
    expect(quota.remaining).toBe(13);
  });

  it('passes when MX records exist', async () => {
    const resolver = {
      resolveMx: async () => [{ exchange: 'mx.systemsltd.com', priority: 10 }],
      resolve4: async () => [],
      resolve6: async () => [],
    };
    const res = await validateRecipientMx('hr@systemsltd.com', resolver);
    expect(res).toHaveLength(1);
  });

  it('falls back to A/AAAA when MX returns ENODATA', async () => {
    const resolver = {
      resolveMx: async () => {
        throw Object.assign(new Error('queryMx ENODATA'), { code: 'ENODATA' });
      },
      resolve4: async () => ['93.184.216.34'],
      resolve6: async () => [],
    };
    const res = await validateRecipientMx('hr@ajaia.com', resolver);
    expect(res).toEqual(['93.184.216.34']);
  });

  it('blocks on definitive NXDOMAIN (ENOTFOUND on both MX and A)', async () => {
    const resolver = {
      resolveMx: async () => {
        throw Object.assign(new Error('ENOTFOUND'), { code: 'ENOTFOUND' });
      },
      resolve4: async () => {
        throw Object.assign(new Error('ENOTFOUND'), { code: 'ENOTFOUND' });
      },
      resolve6: async () => {
        throw Object.assign(new Error('ENOTFOUND'), { code: 'ENOTFOUND' });
      },
    };
    await expect(
      validateRecipientMx('hr@nonexistent-domain-xyz.com', resolver)
    ).rejects.toThrow(/NXDOMAIN/);
  });

  it('does not block on ETIMEOUT, ECONNREFUSED, or SERVFAIL', async () => {
    for (const code of ['ETIMEOUT', 'ECONNREFUSED', 'ESERVFAIL']) {
      const resolver = {
        resolveMx: async () => {
          throw Object.assign(new Error(code), { code });
        },
        resolve4: async () => [],
        resolve6: async () => [],
      };
      await expect(
        validateRecipientMx('hr@systemsltd.com', resolver)
      ).resolves.toEqual([]);
    }
  });

  it('blocks sending to pending contacts (including existing drafts)', () => {
    const user = {
      gmail: { connected: true, refreshTokenEnc: 'enc' },
      sendQuota: { date: today, count: 0 },
    };

    expect(() =>
      checkSendPreconditions({
        user,
        application: { status: 'draft' },
        contact: { status: 'pending', hrEmail: 'hr@pending.pk' },
        now,
      })
    ).toThrow(/pending admin approval/i);
  });

  it('reserves and releases daily quota atomically', async () => {
    const fakeUserModel = {
      findOneAndUpdate: vi
        .fn()
        .mockResolvedValueOnce({ sendQuota: { date: today, count: 5 } })
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ sendQuota: { date: today, count: 4 } }),
    };

    const reserved = await reserveDailyQuota(fakeUserModel, 'u1', 15, now);
    expect(reserved.used).toBe(5);
    expect(reserved.remaining).toBe(10);

    await expect(reserveDailyQuota(fakeUserModel, 'u1', 15, now)).rejects.toThrow(
      /Daily send limit/i
    );

    await releaseDailyQuota(fakeUserModel, 'u1', today);
    expect(fakeUserModel.findOneAndUpdate).toHaveBeenLastCalledWith(
      { _id: 'u1', 'sendQuota.date': today, 'sendQuota.count': { $gt: 0 } },
      { $inc: { 'sendQuota.count': -1 } }
    );
  });

  describe('sendApplication atomic lock & rollback', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
      vi.spyOn(ActivityLog, 'create').mockResolvedValue({});
      vi.spyOn(Resolver.prototype, 'resolveMx').mockResolvedValue([
        { exchange: 'mx.gmail.com', priority: 10 },
      ]);
    });

    it('rejects concurrent send with 409 when atomic sending lock returns null', async () => {
      vi.spyOn(Application, 'findOne').mockImplementation((query) => {
        if (query?._id) {
          return Promise.resolve({
            _id: 'app1',
            userId: 'u1',
            resumeId: 'res1',
            contactId: 'c1',
            status: 'draft',
          });
        }
        return Promise.resolve(null);
      });
      vi.spyOn(User, 'findById').mockReturnValue({
        select: vi.fn().mockResolvedValue({
          _id: 'u1',
          name: 'Test User',
          email: 'user@example.com',
          gmail: { connected: true, refreshTokenEnc: 'enc' },
          sendQuota: { date: todayUtcKey(), count: 0 },
        }),
      });
      vi.spyOn(Contact, 'findById').mockResolvedValue({
        _id: 'c1',
        status: 'active',
        hrEmail: 'hr@gmail.com',
      });
      vi.spyOn(Contact, 'find').mockReturnValue({
        select: vi.fn().mockResolvedValue([{ _id: 'c1' }]),
      });
      vi.spyOn(Resume, 'findOne').mockReturnValue({
        select: vi.fn().mockResolvedValue({
          _id: 'res1',
          filePath: '/tmp/cv.pdf',
          filename: 'cv.pdf',
          mimeType: 'application/pdf',
        }),
      });
      vi.spyOn(Application, 'findOneAndUpdate').mockResolvedValue(null);

      const next = vi.fn();
      await sendApplication({ params: { id: 'app1' }, user: { _id: 'u1' }, body: {} }, {}, next);

      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({ statusCode: 409, code: 'ALREADY_SENDING' })
      );
    });

    it('rolls back status to failed and releases quota if an error occurs after locking', async () => {
      vi.spyOn(Application, 'findOne').mockImplementation((query) => {
        if (query?._id) {
          return Promise.resolve({
            _id: 'app1',
            userId: 'u1',
            resumeId: 'res1',
            contactId: 'c1',
            status: 'draft',
          });
        }
        return Promise.resolve(null);
      });
      vi.spyOn(User, 'findById').mockReturnValue({
        select: vi.fn().mockResolvedValue({
          _id: 'u1',
          name: 'Test User',
          email: 'user@example.com',
          gmail: { connected: true, refreshTokenEnc: 'bad-token-format' },
          sendQuota: { date: todayUtcKey(), count: 0 },
        }),
      });
      vi.spyOn(Contact, 'findById').mockResolvedValue({
        _id: 'c1',
        status: 'active',
        hrEmail: 'hr@gmail.com',
      });
      vi.spyOn(Contact, 'find').mockReturnValue({
        select: vi.fn().mockResolvedValue([{ _id: 'c1' }]),
      });
      vi.spyOn(Resume, 'findOne').mockReturnValue({
        select: vi.fn().mockResolvedValue({
          _id: 'res1',
          filePath: '/tmp/cv.pdf',
          filename: 'cv.pdf',
          mimeType: 'application/pdf',
        }),
      });
      vi.spyOn(Application, 'findOneAndUpdate').mockResolvedValue({
        _id: 'app1',
        status: 'sending',
        subject: 'Sub',
        coverLetter: 'Body',
      });
      const userUpdateSpy = vi
        .spyOn(User, 'findOneAndUpdate')
        .mockResolvedValueOnce({ sendQuota: { date: todayUtcKey(), count: 1 } })
        .mockResolvedValueOnce({ sendQuota: { date: todayUtcKey(), count: 0 } });
      const appFailSpy = vi
        .spyOn(Application, 'findByIdAndUpdate')
        .mockResolvedValue({});

      const next = vi.fn();
      await sendApplication({ params: { id: 'app1' }, user: { _id: 'u1' }, body: {} }, {}, next);

      expect(appFailSpy).toHaveBeenCalledWith(
        'app1',
        expect.objectContaining({
          $set: expect.objectContaining({ status: 'failed' }),
        })
      );
      expect(userUpdateSpy).toHaveBeenCalledTimes(2);
      expect(next).toHaveBeenCalledTimes(1);
    });
  });
});
