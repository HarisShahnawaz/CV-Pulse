import { env } from '../config/env.js';
import { AUTH_COOKIE_NAME } from '../middleware/auth.js';
import { safeRemoveFile } from '../middleware/upload.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { Application } from '../models/Application.js';
import { Contact } from '../models/Contact.js';
import { Feedback } from '../models/Feedback.js';
import { Resume } from '../models/Resume.js';
import { ScoreReport } from '../models/ScoreReport.js';
import { User } from '../models/User.js';
import { decryptToken } from '../services/crypto.js';
import { revokeGmailToken } from '../services/gmail.js';
import { deleteFromGridFS } from '../services/gridfs.js';

export async function deleteMyAccount(req, res, next) {
  try {
    const userId = req.user._id;
    const user = await User.findById(userId).select('+gmail.refreshTokenEnc');

    if (user?.gmail?.refreshTokenEnc) {
      try {
        const plain = decryptToken(user.gmail.refreshTokenEnc);
        await revokeGmailToken(plain);
      } catch {
        // Proceed with account deletion even if token revoke fails
      }
    }

    const resumes = await Resume.find({ userId }).select('+gridFsFileId +filePath');
    await Promise.all(
      resumes.flatMap((r) => [
        deleteFromGridFS(r.gridFsFileId),
        safeRemoveFile(r.filePath),
      ])
    );

    await Promise.all([
      Application.deleteMany({ userId }),
      ScoreReport.deleteMany({ userId }),
      Resume.deleteMany({ userId }),
      ActivityLog.updateMany(
        { userId },
        { $unset: { userId: 1, ipAddress: 1, device: 1 }, $set: { userEmail: '' } }
      ),
      Feedback.updateMany(
        { userId },
        { $unset: { userId: 1 }, $set: { userEmail: '' } }
      ),
      Contact.updateMany(
        { 'reports.userId': userId },
        { $pull: { reports: { userId } } }
      ),
      User.deleteOne({ _id: userId }),
    ]);

    res.clearCookie(AUTH_COOKIE_NAME, {
      httpOnly: true,
      secure: env.isProd,
      sameSite: 'lax',
      path: '/',
    });

    res.json({ message: 'Your account and all associated data have been deleted.' });
  } catch (err) {
    next(err);
  }
}
