import fsPromises from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import { AppError } from './error.js';

export const ALLOWED_MIME_TYPES = {
  'application/pdf': '.pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
};

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    const allowedExt = ALLOWED_MIME_TYPES[file.mimetype];
    const originalExt = path.extname(file.originalname || '').toLowerCase();
    if (!allowedExt || originalExt !== allowedExt) {
      return cb(
        new AppError(
          400,
          'Only PDF and DOCX files are allowed.',
          'UNSUPPORTED_FILE_TYPE'
        )
      );
    }
    cb(null, true);
  },
});

export function uploadResumeSingle(req, res, next) {
  upload.single('file')(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(
          new AppError(400, 'File size must not exceed 5 MB.', 'FILE_TOO_LARGE')
        );
      }
      return next(new AppError(400, err.message, 'UPLOAD_ERROR'));
    }
    return next(err);
  });
}

export function validateMagicBytesBuffer(buffer, mimeType) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) {
    return false;
  }

  if (mimeType === 'application/pdf') {
    return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }

  if (
    mimeType ===
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    // DOCX is a ZIP container starting with PK\x03\x04
    return (
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      buffer[2] === 0x03 &&
      buffer[3] === 0x04
    );
  }

  return false;
}

export async function safeRemoveFile(filePath) {
  if (!filePath) return;
  try {
    await fsPromises.unlink(filePath);
  } catch {
    // Ignore missing file on cleanup
  }
}
