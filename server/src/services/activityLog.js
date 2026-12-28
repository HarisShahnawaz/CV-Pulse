import { ActivityLog } from '../models/ActivityLog.js';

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

export async function logActivity({
  type,
  user,
  userId,
  userEmail,
  result = 'success',
  meta = {},
}) {
  try {
    await ActivityLog.create({
      type,
      userId: userId || user?._id || undefined,
      userEmail: (userEmail || user?.email || '').toLowerCase(),
      result,
      meta: sanitizeLogMeta(meta),
    });
  } catch {
    // Never break primary flows if audit logging fails
  }
}
