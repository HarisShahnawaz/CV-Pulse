import { env } from '../config/env.js';
import { AppError } from './error.js';

export function isAdminEmail(email, adminEmailsEnv = env.ADMIN_EMAILS) {
  if (!email) return false;
  const admins = String(adminEmailsEnv || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (admins.length === 0) {
    return false;
  }

  return admins.includes(String(email).trim().toLowerCase());
}

export function serializeUser(user) {
  if (!user) return null;
  const plain = typeof user.toJSON === 'function' ? user.toJSON() : { ...user };
  return {
    ...plain,
    isAdmin: isAdminEmail(plain.email),
  };
}

export function requireAdmin(req, _res, next) {
  if (!req.user || !isAdminEmail(req.user.email)) {
    return next(
      new AppError(403, 'Admin privileges are required.', 'FORBIDDEN')
    );
  }
  return next();
}
