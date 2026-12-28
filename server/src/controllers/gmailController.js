import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { serializeUser } from '../middleware/admin.js';
import { User } from '../models/User.js';
import { decryptToken, encryptToken } from '../services/crypto.js';
import {
  createGmailOAuthClient,
  GMAIL_SEND_SCOPE,
  revokeGmailToken,
} from '../services/gmail.js';

const GMAIL_STATE_COOKIE = 'cvp_gmail_state';
const STATE_TTL_MS = 10 * 60 * 1000;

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

export function connectGmail(req, res) {
  const state = crypto.randomBytes(32).toString('hex');
  res.cookie(GMAIL_STATE_COOKIE, state, {
    ...getStateCookieOptions(),
    maxAge: STATE_TTL_MS,
  });

  const oauth2Client = createGmailOAuthClient();
  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: [GMAIL_SEND_SCOPE],
    include_granted_scopes: true,
    login_hint: req.user.email,
    state,
  });

  if (req.query.format === 'json') {
    return res.json({ url: authUrl });
  }
  return res.redirect(authUrl);
}

export async function gmailCallback(req, res) {
  const { code, state, error } = req.query;
  const expectedState = req.cookies?.[GMAIL_STATE_COOKIE];
  res.clearCookie(GMAIL_STATE_COOKIE, getStateCookieOptions());

  if (error || !code || !statesMatch(expectedState, String(state || ''))) {
    return res.redirect(`${env.CLIENT_URL}/settings?gmail=error`);
  }

  try {
    const oauth2Client = createGmailOAuthClient();
    const { tokens } = await oauth2Client.getToken(String(code));

    const existingUser = await User.findById(req.user._id).select(
      '+gmail.refreshTokenEnc'
    );
    const refreshToken = tokens.refresh_token;

    if (!refreshToken && !existingUser?.gmail?.refreshTokenEnc) {
      return res.redirect(`${env.CLIENT_URL}/settings?gmail=no_refresh_token`);
    }

    const update = {
      'gmail.connected': true,
      'gmail.connectedAt': new Date(),
    };
    if (refreshToken) {
      update['gmail.refreshTokenEnc'] = encryptToken(refreshToken);
    }

    await User.findByIdAndUpdate(req.user._id, { $set: update });
    return res.redirect(`${env.CLIENT_URL}/settings?gmail=connected`);
  } catch {
    return res.redirect(`${env.CLIENT_URL}/settings?gmail=error`);
  }
}

export async function disconnectGmail(req, res, next) {
  try {
    const user = await User.findById(req.user._id).select(
      '+gmail.refreshTokenEnc'
    );
    if (user?.gmail?.refreshTokenEnc) {
      try {
        const plain = decryptToken(user.gmail.refreshTokenEnc);
        await revokeGmailToken(plain);
      } catch {
        // Proceed with deleting local token even if decrypt/revoke fails
      }
    }

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      {
        $set: { 'gmail.connected': false },
        $unset: { 'gmail.refreshTokenEnc': 1, 'gmail.connectedAt': 1 },
      },
      { new: true }
    );

    res.json({ message: 'Gmail disconnected', user: serializeUser(updated) });
  } catch (err) {
    next(err);
  }
}
