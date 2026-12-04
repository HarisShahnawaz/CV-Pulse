import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../middleware/error.js';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

function getEncryptionKey() {
  if (!env.TOKEN_ENCRYPTION_KEY) {
    throw new AppError(
      503,
      'TOKEN_ENCRYPTION_KEY is not configured on the server.',
      'ENCRYPTION_NOT_CONFIGURED'
    );
  }
  const key = Buffer.from(env.TOKEN_ENCRYPTION_KEY, 'base64');
  if (key.length !== 32) {
    throw new AppError(
      500,
      'TOKEN_ENCRYPTION_KEY must decode to exactly 32 bytes (base64).',
      'INVALID_ENCRYPTION_KEY'
    );
  }
  return key;
}

export function encryptToken(plaintext) {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();
  return [
    iv.toString('base64'),
    authTag.toString('base64'),
    encrypted.toString('base64'),
  ].join('.');
}

export function decryptToken(payload) {
  const key = getEncryptionKey();
  const parts = String(payload || '').split('.');
  if (parts.length !== 3) {
    throw new AppError(500, 'Stored token format is invalid.', 'INVALID_TOKEN_FORMAT');
  }
  const [ivB64, tagB64, dataB64] = parts;
  const iv = Buffer.from(ivB64, 'base64');
  const authTag = Buffer.from(tagB64, 'base64');
  const ciphertext = Buffer.from(dataB64, 'base64');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}
