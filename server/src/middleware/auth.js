import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from './error.js';

export const AUTH_COOKIE_NAME = 'cvp_token';

export async function requireAuth(req, _res, next) {
  try {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
      throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
    }

    let payload;
    try {
      payload = jwt.verify(token, env.JWT_SECRET);
    } catch {
      throw new AppError(401, 'Invalid or expired session', 'INVALID_TOKEN');
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      throw new AppError(401, 'Account not found', 'UNAUTHORIZED');
    }

    if (user.status === 'suspended') {
      throw new AppError(
        403,
        'Your account has been suspended.',
        'ACCOUNT_SUSPENDED'
      );
    }

    const now = new Date();
    const lastActiveMs = user.lastActiveAt
      ? new Date(user.lastActiveAt).getTime()
      : 0;
    if (!lastActiveMs || now.getTime() - lastActiveMs > 5 * 60 * 1000) {
      user.lastActiveAt = now;
      User.updateOne({ _id: user._id }, { $set: { lastActiveAt: now } }).catch(
        () => {}
      );
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}
