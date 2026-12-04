import dns from 'node:dns/promises';
import { z } from 'zod';
import { AppError } from '../middleware/error.js';

const COOLDOWN_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

export function todayUtcKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function getRemainingQuota(sendQuota = {}, dailyLimit = 15, now = new Date()) {
  const today = todayUtcKey(now);
  const used = sendQuota?.date === today ? Number(sendQuota.count || 0) : 0;
  const remaining = Math.max(0, dailyLimit - used);
  return { used, limit: dailyLimit, remaining, date: today };
}

export function isWithinCooldown(lastSentAt, now = new Date(), days = COOLDOWN_DAYS) {
  if (!lastSentAt) return false;
  const sentMs = new Date(lastSentAt).getTime();
  if (Number.isNaN(sentMs)) return false;
  return now.getTime() - sentMs < days * DAY_MS;
}

export function isBounceErrorMessage(message) {
  const text = String(message || '').toLowerCase();
  return (
    text.includes('550') ||
    text.includes('invalid recipient') ||
    text.includes('address not found') ||
    text.includes('user unknown') ||
    text.includes('mailbox unavailable') ||
    text.includes('does not exist') ||
    text.includes('recipient address rejected') ||
    text.includes('bounce')
  );
}

export async function validateRecipientMx(email) {
  const parsed = z.string().trim().email().safeParse(email);
  if (!parsed.success) {
    throw new AppError(400, 'Recipient email address is invalid.', 'INVALID_EMAIL');
  }

  const domain = parsed.data.split('@')[1]?.toLowerCase();
  if (!domain) {
    throw new AppError(400, 'Recipient email domain is missing.', 'INVALID_EMAIL');
  }

  try {
    const records = await dns.resolveMx(domain);
    const validRecords = (records || []).filter(
      (rec) => rec.exchange && rec.exchange !== '.'
    );
    if (validRecords.length === 0) {
      throw new AppError(
        400,
        `No valid mail server (MX record) found for "${domain}".`,
        'NO_MX_RECORD'
      );
    }
    return validRecords;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      400,
      `Recipient domain "${domain}" cannot receive email (MX lookup failed).`,
      'MX_LOOKUP_FAILED'
    );
  }
}

export function checkSendPreconditions({
  user,
  application,
  contact,
  recentSentToSameHr,
  dailyLimit = 15,
  now = new Date(),
}) {
  if (!user?.gmail?.connected || !user?.gmail?.refreshTokenEnc) {
    throw new AppError(
      400,
      'Please connect your Gmail account in Settings before sending.',
      'GMAIL_NOT_CONNECTED'
    );
  }

  if (!contact) {
    throw new AppError(404, 'Recipient contact not found.', 'CONTACT_NOT_FOUND');
  }
  if (contact.status === 'opted_out') {
    throw new AppError(
      403,
      'This contact has opted out and cannot be emailed.',
      'CONTACT_OPTED_OUT'
    );
  }
  if (contact.status === 'bounced') {
    throw new AppError(
      400,
      'This HR address previously bounced and cannot be emailed.',
      'CONTACT_BOUNCED'
    );
  }

  if (!application) {
    throw new AppError(404, 'Application draft not found.', 'NOT_FOUND');
  }
  if (application.status === 'sent') {
    throw new AppError(
      409,
      'This application has already been sent.',
      'ALREADY_SENT'
    );
  }
  if (application.status === 'sending') {
    throw new AppError(
      409,
      'This application is currently being sent.',
      'ALREADY_SENDING'
    );
  }

  const quota = getRemainingQuota(user.sendQuota, dailyLimit, now);
  if (quota.remaining <= 0) {
    throw new AppError(
      429,
      `Daily send limit of ${dailyLimit} emails reached. Your quota resets tomorrow.`,
      'DAILY_LIMIT_REACHED'
    );
  }

  if (recentSentToSameHr && isWithinCooldown(recentSentToSameHr.sentAt, now)) {
    throw new AppError(
      409,
      `You already sent an email to ${contact.hrEmail} within the last ${COOLDOWN_DAYS} days.`,
      'COOLDOWN_ACTIVE'
    );
  }

  return quota;
}
