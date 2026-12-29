import { Readable } from 'node:stream';
import mongoose from 'mongoose';

const BUCKET_NAME = 'resumes';

export function getResumesBucket() {
  const db = mongoose.connection?.db;
  if (!db) {
    throw new Error('MongoDB connection is not ready for GridFS operations.');
  }
  return new mongoose.mongo.GridFSBucket(db, { bucketName: BUCKET_NAME });
}

export async function uploadBufferToGridFS({
  buffer,
  filename,
  mimeType,
  userId,
}) {
  const bucket = getResumesBucket();
  return new Promise((resolve, reject) => {
    const uploadStream = bucket.openUploadStream(filename, {
      contentType: mimeType,
      metadata: {
        userId: userId ? userId.toString() : undefined,
        mimeType,
      },
    });
    uploadStream.on('error', reject);
    uploadStream.on('finish', () => resolve(uploadStream.id));
    Readable.from(buffer).pipe(uploadStream);
  });
}

export async function readBufferFromGridFS(fileId) {
  if (!fileId) {
    throw new Error('GridFS fileId is required.');
  }
  const bucket = getResumesBucket();
  const objectId =
    typeof fileId === 'string'
      ? new mongoose.Types.ObjectId(fileId)
      : fileId;

  return new Promise((resolve, reject) => {
    const chunks = [];
    const downloadStream = bucket.openDownloadStream(objectId);
    downloadStream.on('data', (chunk) => chunks.push(chunk));
    downloadStream.on('error', reject);
    downloadStream.on('end', () => resolve(Buffer.concat(chunks)));
  });
}

export async function deleteFromGridFS(fileId) {
  if (!fileId) return;
  try {
    const bucket = getResumesBucket();
    const objectId =
      typeof fileId === 'string'
        ? new mongoose.Types.ObjectId(fileId)
        : fileId;
    await bucket.delete(objectId);
  } catch {
    // Ignore missing GridFS file on cleanup
  }
}
