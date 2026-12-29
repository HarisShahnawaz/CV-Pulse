import { EventEmitter } from 'node:events';
import { Writable } from 'node:stream';
import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { validateMagicBytesBuffer } from '../src/middleware/upload.js';
import { buildRawMimeMessage } from '../src/services/gmail.js';
import {
  deleteFromGridFS,
  readBufferFromGridFS,
  uploadBufferToGridFS,
} from '../src/services/gridfs.js';

describe('GridFS storage & memory upload validation', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('validates PDF and DOCX magic bytes directly from memory buffers', () => {
    const pdfBuf = Buffer.from('%PDF-1.7\nhello', 'ascii');
    const docxBuf = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00]);
    const fakeBuf = Buffer.from('NOT_A_PDF_OR_DOCX', 'ascii');

    expect(validateMagicBytesBuffer(pdfBuf, 'application/pdf')).toBe(true);
    expect(
      validateMagicBytesBuffer(
        docxBuf,
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      )
    ).toBe(true);
    expect(validateMagicBytesBuffer(fakeBuf, 'application/pdf')).toBe(false);
    expect(validateMagicBytesBuffer(Buffer.from('ab'), 'application/pdf')).toBe(false);
  });

  it('uploads, reads, and deletes buffers via MongoDB GridFSBucket', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const storedChunks = [];
    const deleteSpy = vi.fn().mockResolvedValue(undefined);

    const fakeBucket = {
      openUploadStream: vi.fn(() => {
        const ws = new Writable({
          write(chunk, _enc, cb) {
            storedChunks.push(chunk);
            cb();
          },
        });
        ws.id = fakeId;
        return ws;
      }),
      openDownloadStream: vi.fn(() => {
        const rs = new EventEmitter();
        queueMicrotask(() => {
          rs.emit('data', Buffer.concat(storedChunks));
          rs.emit('end');
        });
        return rs;
      }),
      delete: deleteSpy,
    };

    vi.spyOn(mongoose, 'connection', 'get').mockReturnValue({ db: {} });
    vi.spyOn(mongoose.mongo, 'GridFSBucket').mockImplementation(
      function MockBucket() {
        return fakeBucket;
      }
    );

    const input = Buffer.from('%PDF-1.4\nCV content');
    const uploadedId = await uploadBufferToGridFS({
      buffer: input,
      filename: 'cv.pdf',
      mimeType: 'application/pdf',
      userId: fakeId,
    });
    expect(uploadedId).toBe(fakeId);

    const downloaded = await readBufferFromGridFS(uploadedId);
    expect(downloaded.toString('ascii')).toBe('%PDF-1.4\nCV content');

    await deleteFromGridFS(uploadedId);
    expect(deleteSpy).toHaveBeenCalledWith(fakeId);
  });

  it('builds valid base64url MIME email with buffer attachment', () => {
    const raw = buildRawMimeMessage({
      fromName: 'Ayesha',
      fromEmail: 'ayesha@example.com',
      toEmail: 'hr@company.com',
      subject: 'Application for Frontend Developer - Ayesha',
      bodyText: 'Hello HR team',
      attachmentFilename: 'cv.pdf',
      attachmentMimeType: 'application/pdf',
      attachmentBuffer: Buffer.from('%PDF-1.4\nCV'),
    });

    const decoded = Buffer.from(raw, 'base64url').toString('utf8');
    expect(decoded).toContain('From: "Ayesha" <ayesha@example.com>');
    expect(decoded).toContain('To: hr@company.com');
    expect(decoded).toContain('filename="cv.pdf"');
  });
});
