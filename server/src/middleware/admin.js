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

export function getEffectiveRole(user, adminEmailsEnv = env.ADMIN_EMAILS) {
  if (!user) return 'user';
  if (isAdminEmail(user.email, adminEmailsEnv)) {
    return 'super_admin';
  }
  if (user.role === 'super_admin' || user.role === 'moderator') {
    return user.role;
  }
  return 'user';
}

export function serializeUser(user, { includeSecurityDevice = false } = {}) {
  if (!user) return null;
  const plain = typeof user.toJSON === 'function' ? user.toJSON() : { ...user };
  if (!includeSecurityDevice) {
    delete plain.lastLoginDevice;
  }
  const effectiveRole = getEffectiveRole(plain);
  return {
    ...plain,
    role: effectiveRole,
    isAdmin: effectiveRole === 'super_admin' || effectiveRole === 'moderator',
    isSuperAdmin: effectiveRole === 'super_admin',
    isEnvSuperAdmin: isAdminEmail(plain.email),
  };
}

export function requireModeratorOrAdmin(req, _res, next) {
  const role = getEffectiveRole(req.user);
  if (!req.user || (role !== 'super_admin' && role !== 'moderator')) {
    return next(
      new AppError(403, 'Moderator or admin privileges are required.', 'FORBIDDEN')
    );
  }
  return next();
}

export function requireSuperAdmin(req, _res, next) {
  const role = getEffectiveRole(req.user);
  if (!req.user || role !== 'super_admin') {
    return next(
      new AppError(403, 'Super admin privileges are required.', 'FORBIDDEN')
    );
  }
  return next();
}

export const requireAdmin = requireModeratorOrAdmin;
