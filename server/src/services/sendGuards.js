import { Resolver } from 'node:dns/promises';
import { z } from 'zod';
import { AppError } from '../middleware/error.js';

const COOLDOWN_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const PUBLIC_DNS_SERVERS = ['8.8.8.8', '1.1.1.1'];

function createPublicResolver() {
  const resolver = new Resolver({ timeout: 4000, tries: 2 });
  resolver.setServers(PUBLIC_DNS_SERVERS);
  return resolver;
}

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

export async function validateRecipientMx(email, resolver = createPublicResolver()) {
  const parsed = z.string().trim().email().safeParse(email);
  if (!parsed.success) {
    throw new AppError(400, 'Recipient email address is invalid.', 'INVALID_EMAIL');
  }

  const domain = parsed.data.split('@')[1]?.toLowerCase();
  if (!domain) {
    throw new AppError(400, 'Recipient email domain is missing.', 'INVALID_EMAIL');
  }

  let mxCode = null;
  try {
    const records = await resolver.resolveMx(domain);
    const validRecords = (records || []).filter(
      (rec) => rec.exchange && rec.exchange !== '.'
    );
    if (validRecords.length > 0) {
      return validRecords;
    }
    mxCode = 'ENODATA';
  } catch (err) {
    mxCode = err?.code || 'UNKNOWN';
    console.error(`[mx] domain=${domain} code=${mxCode}`);

    if (mxCode !== 'ENODATA' && mxCode !== 'ENOTFOUND') {
      console.warn(
        `[mx] allowing send despite transient MX lookup error for ${domain} (${mxCode})`
      );
      return [];
    }
  }

  const [v4Res, v6Res] = await Promise.allSettled([
    resolver.resolve4(domain),
    resolver.resolve6(domain),
  ]);

  const v4Records = v4Res.status === 'fulfilled' ? v4Res.value || [] : [];
  const v6Records = v6Res.status === 'fulfilled' ? v6Res.value || [] : [];

  if (v4Records.length > 0 || v6Records.length > 0) {
    return [...v4Records, ...v6Records];
  }

  const a4Code = v4Res.status === 'rejected' ? v4Res.reason?.code || 'UNKNOWN' : 'ENODATA';
  const a6Code = v6Res.status === 'rejected' ? v6Res.reason?.code || 'UNKNOWN' : 'ENODATA';
  console.error(`[mx] domain=${domain} code=${a4Code}`);

  // Block only on definitive NXDOMAIN (ENOTFOUND on both MX and A)
  if (mxCode === 'ENOTFOUND' && a4Code === 'ENOTFOUND') {
    throw new AppError(
      400,
      `Recipient domain "${domain}" does not exist (NXDOMAIN).`,
      'NXDOMAIN'
    );
  }

  console.warn(
    `[mx] allowing send for ${domain} (mx=${mxCode}, a=${a4Code}, aaaa=${a6Code})`
  );
  return [];
}

export function checkSendPreconditions({
  user,
  application,
  contact,
  recentSentToSameHr,
  dailyLimit = 15,
  now = new Date(),
}) {
  if (user?.status === 'suspended') {
    throw new AppError(
      403,
      'Your account has been suspended and cannot send emails.',
      'ACCOUNT_SUSPENDED'
    );
  }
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
  if (contact.status === 'pending') {
    throw new AppError(
      403,
      'This contact is pending admin approval and cannot be emailed yet.',
      'CONTACT_PENDING'
    );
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
  if (contact.status !== 'active') {
    throw new AppError(
      400,
      'This contact is not approved for emailing.',
      'CONTACT_NOT_ACTIVE'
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

export async function reserveDailyQuota(
  UserModel,
  userId,
  dailyLimit = 15,
  now = new Date()
) {
  const today = todayUtcKey(now);
  const updatedUser = await UserModel.findOneAndUpdate(
    {
      _id: userId,
      $or: [
        { 'sendQuota.date': { $ne: today } },
        { 'sendQuota.date': today, 'sendQuota.count': { $lt: dailyLimit } },
      ],
    },
    [
      {
        $set: {
          'sendQuota.date': today,
          'sendQuota.count': {
            $cond: [
              { $eq: ['$sendQuota.date', today] },
              { $add: [{ $ifNull: ['$sendQuota.count', 0] }, 1] },
              1,
            ],
          },
        },
      },
    ],
    { new: true }
  );

  if (!updatedUser) {
    throw new AppError(
      429,
      `Daily send limit of ${dailyLimit} emails reached. Your quota resets tomorrow.`,
      'DAILY_LIMIT_REACHED'
    );
  }

  return getRemainingQuota(updatedUser.sendQuota, dailyLimit, now);
}

export async function releaseDailyQuota(
  UserModel,
  userId,
  today = todayUtcKey()
) {
  await UserModel.findOneAndUpdate(
    {
      _id: userId,
      'sendQuota.date': today,
      'sendQuota.count': { $gt: 0 },
    },
    { $inc: { 'sendQuota.count': -1 } }
  );
}
