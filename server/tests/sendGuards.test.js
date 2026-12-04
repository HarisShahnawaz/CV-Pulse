import { describe, expect, it } from 'vitest';
import {
  checkSendPreconditions,
  getRemainingQuota,
  isBounceErrorMessage,
  isWithinCooldown,
  todayUtcKey,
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
});
