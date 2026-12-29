import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { google } from 'googleapis';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AUTH_COOKIE_NAME } from '../middleware/auth.js';
import { serializeUser } from '../middleware/admin.js';
import { AppError } from '../middleware/error.js';
import { logActivity } from '../services/activityLog.js';
import { parseUserAgent } from '../utils/userAgent.js';

const OAUTH_STATE_COOKIE = 'cvp_oauth_state';
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;
const JWT_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const LOGIN_SCOPES = ['openid', 'email', 'profile'];

function createOAuthClient() {
  return new google.auth.OAuth2(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    env.GOOGLE_REDIRECT_URI
  );
}

function getAuthCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProd,
    // Vercel /api/* rewrite keeps auth cookies first-party on the same domain
    sameSite: 'lax',
    path: '/',
  };
}

function getStateCookieOptions() {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: 'lax',
    path: '/',
  };
}

function statesMatch(expected, received) {
  if (!expected || !received || expected.length !== received.length) {
    return false;
  }
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(received));
}

function issueAuthCookie(res, userId) {
  const token = jwt.sign({ sub: userId.toString() }, env.JWT_SECRET, {
    expiresIn: '7d',
  });
  res.cookie(AUTH_COOKIE_NAME, token, {
    ...getAuthCookieOptions(),
    maxAge: JWT_TTL_MS,
  });
}

async function exchangeGoogleCode(code, req) {
  const oauth2Client = createOAuthClient();
  const { tokens } = await oauth2Client.getToken(code);

  if (!tokens.id_token) {
    throw new AppError(401, 'Google did not return an ID token', 'OAUTH_NO_ID_TOKEN');
  }

  const ticket = await oauth2Client.verifyIdToken({
    idToken: tokens.id_token,
    audience: env.GOOGLE_CLIENT_ID,
  });
  const payload = ticket.getPayload();

  if (!payload?.sub || !payload?.email || !payload.email_verified) {
    throw new AppError(401, 'Verified Google email is required', 'OAUTH_UNVERIFIED');
  }

  const setFields = {
    googleId: payload.sub,
    email: payload.email.toLowerCase(),
    name: payload.name || payload.email.split('@')[0],
    avatar: payload.picture || '',
    lastActiveAt: new Date(),
  };

  if (req?.headers?.['user-agent']) {
    const parsed = parseUserAgent(req.headers['user-agent']);
    setFields.lastLoginDevice = { ...parsed, at: new Date() };
  }

  const user = await User.findOneAndUpdate(
    { $or: [{ googleId: payload.sub }, { email: payload.email.toLowerCase() }] },
    { $set: setFields },
    { upsert: true, new: true, runValidators: true }
  );

  return user;
}

function buildGoogleAuthUrl(res) {
  const state = crypto.randomBytes(32).toString('hex');
  res.cookie(OAUTH_STATE_COOKIE, state, {
    ...getStateCookieOptions(),
    maxAge: OAUTH_STATE_TTL_MS,
  });

  const oauth2Client = createOAuthClient();
  return oauth2Client.generateAuthUrl({
    access_type: 'online',
    scope: LOGIN_SCOPES,
    state,
    prompt: 'select_account',
  });
}

export async function handleGoogleAuthPost(req, res, next) {
  try {
    const { code, state } = req.body || {};

    if (!code) {
      const url = buildGoogleAuthUrl(res);
      return res.json({ url });
    }

    const expectedState = req.cookies?.[OAUTH_STATE_COOKIE];
    res.clearCookie(OAUTH_STATE_COOKIE, getStateCookieOptions());

    if (!statesMatch(expectedState, state)) {
      throw new AppError(400, 'Invalid OAuth state', 'INVALID_OAUTH_STATE');
    }

    const user = await exchangeGoogleCode(code, req);
    issueAuthCookie(res, user._id);
    await logActivity({ type: 'login', user, result: 'success', req });
    return res.json({ user: serializeUser(user) });
  } catch (err) {
    if (req.body?.code) {
      await logActivity({
        type: 'login_failed',
        result: 'failed',
        req,
        meta: { reason: err.code || 'OAUTH_FAILED' },
      });
    }
    next(err);
  }
}

export function startGoogleAuthRedirect(_req, res) {
  const url = buildGoogleAuthUrl(res);
  res.redirect(url);
}

export async function googleCallback(req, res) {
  const { code, state, error } = req.query;
  const expectedState = req.cookies?.[OAUTH_STATE_COOKIE];
  res.clearCookie(OAUTH_STATE_COOKIE, getStateCookieOptions());

  if (error || !code || !statesMatch(expectedState, String(state || ''))) {
    await logActivity({
      type: 'login_failed',
      result: 'failed',
      req,
      meta: { reason: error ? String(error) : 'INVALID_OAUTH_STATE' },
    });
    return res.redirect(`${env.CLIENT_URL}/?error=oauth_failed`);
  }

  try {
    const user = await exchangeGoogleCode(String(code), req);
    issueAuthCookie(res, user._id);
    await logActivity({ type: 'login', user, result: 'success', req });
    return res.redirect(`${env.CLIENT_URL}/dashboard`);
  } catch (err) {
    await logActivity({
      type: 'login_failed',
      result: 'failed',
      req,
      meta: { reason: err?.code || 'OAUTH_FAILED' },
    });
    return res.redirect(`${env.CLIENT_URL}/?error=oauth_failed`);
  }
}

export function logout(_req, res) {
  res.clearCookie(AUTH_COOKIE_NAME, getAuthCookieOptions());
  res.json({ message: 'Logged out successfully' });
}

export function getMe(req, res) {
  res.json({ user: serializeUser(req.user) });
}
