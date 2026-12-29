import { ActivityLog } from '../models/ActivityLog.js';
import { User } from '../models/User.js';
import { parseUserAgent } from '../utils/userAgent.js';

export const IP_RETENTION_DAYS = 30;
export const SECURITY_IP_EVENT_TYPES = new Set([
  'login',
  'login_failed',
  'admin_suspend_user',
  'email_sent',
  'email_failed',
]);

const FORBIDDEN_META_KEYS = new Set([
  'rawtext',
  'coverletter',
  'password',
  'token',
  'refreshtoken',
  'refreshtokenenc',
  'apikey',
  'secret',
  'parsed',
  'body',
]);

export function getClientIp(req) {
  if (!req) return '';
  const forwarded = req.headers?.['x-forwarded-for'];
  let raw = '';
  if (typeof forwarded === 'string' && forwarded.trim()) {
    raw = forwarded.split(',')[0].trim();
  } else if (Array.isArray(forwarded) && forwarded.length > 0) {
    raw = String(forwarded[0]).split(',')[0].trim();
  } else {
    raw = req.ip || req.socket?.remoteAddress || '';
  }
  return String(raw).replace(/^::ffff:/i, '').trim().slice(0, 64);
}

export function sanitizeLogMeta(meta = {}) {
  if (!meta || typeof meta !== 'object') return {};
  const clean = {};
  for (const [key, value] of Object.entries(meta)) {
    if (FORBIDDEN_META_KEYS.has(key.toLowerCase())) continue;
    if (value === undefined || value === null) continue;
    if (typeof value === 'string') {
      clean[key] = value.slice(0, 200);
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      clean[key] = value;
    }
  }
  return clean;
}

export async function scrubExpiredIps(now = new Date()) {
  const cutoff = new Date(now.getTime() - IP_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  try {
    await Promise.all([
      ActivityLog.updateMany(
        {
          $or: [{ ipAddress: { $exists: true } }, { device: { $exists: true } }],
          createdAt: { $lt: cutoff },
        },
        { $unset: { ipAddress: 1, device: 1 } }
      ),
      User.updateMany(
        { 'lastLoginDevice.at': { $lt: cutoff } },
        { $unset: { lastLoginDevice: 1 } }
      ),
    ]);
  } catch {
    // Ignore background cleanup errors
  }
}

export async function logActivity({
  type,
  user,
  userId,
  userEmail,
  result = 'success',
  req,
  ipAddress,
  meta = {},
}) {
  try {
    const isSecurityEvent = SECURITY_IP_EVENT_TYPES.has(type);
    const resolvedIp = isSecurityEvent
      ? (ipAddress || getClientIp(req) || undefined)
      : undefined;
    const resolvedDevice =
      isSecurityEvent && req?.headers?.['user-agent']
        ? parseUserAgent(req.headers['user-agent'])
        : undefined;

    const doc = {
      type,
      userId: userId || user?._id || undefined,
      userEmail: (userEmail || user?.email || '').toLowerCase(),
      result,
      meta: sanitizeLogMeta(meta),
    };
    if (resolvedIp) {
      doc.ipAddress = resolvedIp;
    }
    if (resolvedDevice) {
      doc.device = resolvedDevice;
    }

    await ActivityLog.create(doc);
  } catch {
    // Never break primary flows if audit logging fails
  }
}
