import fsPromises from 'node:fs/promises';
import { google } from 'googleapis';
import { env } from '../config/env.js';

export const GMAIL_SEND_SCOPE = 'https://www.googleapis.com/auth/gmail.send';

export function createGmailOAuthClient() {
  return new google.auth.OAuth2(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    env.GMAIL_REDIRECT_URI
  );
}

function sanitizeHeaderValue(value) {
  return String(value || '')
    .replace(/[\r\n]+/g, ' ')
    .trim();
}

function encodeSubjectRfc2047(subject) {
  const clean = sanitizeHeaderValue(subject);
  return `=?UTF-8?B?${Buffer.from(clean, 'utf8').toString('base64')}?=`;
}

function wrapBase64(base64Str) {
  return base64Str.replace(/.{1,76}/g, '$&\r\n').trimEnd();
}

export function buildRawMimeMessage({
  fromName,
  fromEmail,
  toEmail,
  subject,
  bodyText,
  attachmentFilename,
  attachmentMimeType,
  attachmentBuffer,
}) {
  const boundary = `----=_CVPulse_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 10)}`;

  const safeFromName = sanitizeHeaderValue(fromName).replace(/"/g, '');
  const safeFromEmail = sanitizeHeaderValue(fromEmail);
  const safeTo = sanitizeHeaderValue(toEmail);
  const safeFilename = sanitizeHeaderValue(attachmentFilename).replace(/"/g, '');

  const bodyB64 = wrapBase64(Buffer.from(bodyText, 'utf8').toString('base64'));
  const fileB64 = wrapBase64(attachmentBuffer.toString('base64'));

  const lines = [
    `From: "${safeFromName}" <${safeFromEmail}>`,
    `To: ${safeTo}`,
    `Subject: ${encodeSubjectRfc2047(subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    bodyB64,
    '',
    `--${boundary}`,
    `Content-Type: ${attachmentMimeType}; name="${safeFilename}"`,
    `Content-Disposition: attachment; filename="${safeFilename}"`,
    'Content-Transfer-Encoding: base64',
    '',
    fileB64,
    `--${boundary}--`,
  ];

  const raw = lines.join('\r\n');
  return Buffer.from(raw, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export async function sendViaGmail({
  refreshToken,
  fromName,
  fromEmail,
  toEmail,
  subject,
  bodyText,
  attachmentBuffer,
  attachmentPath,
  attachmentFilename,
  attachmentMimeType,
}) {
  const oauth2Client = createGmailOAuthClient();
  oauth2Client.setCredentials({ refresh_token: refreshToken });

  const resolvedBuffer =
    attachmentBuffer || (await fsPromises.readFile(attachmentPath));
  const raw = buildRawMimeMessage({
    fromName,
    fromEmail,
    toEmail,
    subject,
    bodyText,
    attachmentFilename,
    attachmentMimeType,
    attachmentBuffer: resolvedBuffer,
  });

  const gmail = google.gmail({ version: 'v1', auth: oauth2Client });
  const response = await gmail.users.messages.send({
    userId: 'me',
    requestBody: { raw },
  });

  return response.data?.id || '';
}

export async function revokeGmailToken(refreshToken) {
  if (!refreshToken) return;
  const oauth2Client = createGmailOAuthClient();
  try {
    await oauth2Client.revokeToken(refreshToken);
  } catch {
    // Token may already be revoked by user in Google Account settings
  }
}
