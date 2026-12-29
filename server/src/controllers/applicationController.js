import fsPromises from 'node:fs/promises';
import { env } from '../config/env.js';
import { AppError } from '../middleware/error.js';
import { Application } from '../models/Application.js';
import { Contact } from '../models/Contact.js';
import { Resume } from '../models/Resume.js';
import { User } from '../models/User.js';
import { generateCoverLetter } from '../services/coverLetter.js';
import { decryptToken } from '../services/crypto.js';
import { logActivity } from '../services/activityLog.js';
import { sendViaGmail } from '../services/gmail.js';
import { readBufferFromGridFS } from '../services/gridfs.js';
import {
  checkSendPreconditions,
  getRemainingQuota,
  isBounceErrorMessage,
  releaseDailyQuota,
  reserveDailyQuota,
  todayUtcKey,
  validateRecipientMx,
} from '../services/sendGuards.js';

const POPULATE_FIELDS = [
  { path: 'contactId', select: 'companyName city hrEmail sourceUrl status' },
  { path: 'resumeId', select: 'filename mimeType' },
];

export async function createDraft(req, res, next) {
  try {
    const { contactId, resumeId, role, tone } = req.body;
    const cleanRole = role.trim();

    const contact = await Contact.findById(contactId);
    if (!contact) {
      throw new AppError(404, 'Contact not found', 'CONTACT_NOT_FOUND');
    }
    if (contact.status === 'pending') {
      throw new AppError(
        403,
        'This contact is pending admin approval and cannot be emailed yet.',
        'CONTACT_PENDING'
      );
    }
    if (contact.status === 'opted_out') {
      throw new AppError(
        403,
        'This contact has opted out and cannot be emailed.',
        'CONTACT_OPTED_OUT'
      );
    }
    if (contact.status === 'bounced') {
      throw new AppError(
        400,
        'This HR email previously bounced and cannot be used.',
        'CONTACT_BOUNCED'
      );
    }
    if (contact.status !== 'active') {
      throw new AppError(
        400,
        'This contact is not approved for emailing.',
        'CONTACT_NOT_ACTIVE'
      );
    }

    const resume = resumeId
      ? await Resume.findOne({ _id: resumeId, userId: req.user._id })
      : (await Resume.findOne({ userId: req.user._id, isPrimary: true })) ||
        (await Resume.findOne({ userId: req.user._id }).sort({ createdAt: -1 }));

    if (!resume) {
      throw new AppError(
        400,
        'Please upload a CV in My CVs before starting an application draft.',
        'RESUME_REQUIRED'
      );
    }

    const existing = await Application.findOne({
      userId: req.user._id,
      contactId: contact._id,
      role: cleanRole,
    });

    if (existing) {
      if (existing.status === 'sent' || existing.status === 'sending') {
        throw new AppError(
          409,
          `You have already applied to ${contact.companyName} for ${cleanRole}.`,
          'DUPLICATE_APPLICATION'
        );
      }
      await existing.populate(POPULATE_FIELDS);
      return res.json({ application: existing, existing: true });
    }

    const { subject, coverLetter } = await generateCoverLetter({
      user: req.user,
      resume,
      contact,
      role: cleanRole,
      tone: tone || 'professional',
    });

    const application = await Application.create({
      userId: req.user._id,
      resumeId: resume._id,
      contactId: contact._id,
      role: cleanRole,
      subject,
      coverLetter,
      status: 'draft',
    });

    await application.populate(POPULATE_FIELDS);

    return res.status(201).json({ application, existing: false });
  } catch (err) {
    next(err);
  }
}

export async function regenerateDraft(req, res, next) {
  try {
    const app = await Application.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!app) {
      throw new AppError(404, 'Draft not found', 'NOT_FOUND');
    }
    if (app.status !== 'draft' && app.status !== 'failed') {
      throw new AppError(
        400,
        'Only draft or failed applications can be regenerated.',
        'INVALID_STATUS'
      );
    }

    const [contact, resume] = await Promise.all([
      Contact.findById(app.contactId),
      Resume.findOne({ _id: app.resumeId, userId: req.user._id }),
    ]);

    if (!contact || !resume) {
      throw new AppError(404, 'Associated contact or CV not found.', 'NOT_FOUND');
    }

    const { subject, coverLetter } = await generateCoverLetter({
      user: req.user,
      resume,
      contact,
      role: app.role,
      tone: req.body?.tone || 'professional',
    });

    app.subject = subject;
    app.coverLetter = coverLetter;
    await app.save();
    await app.populate(POPULATE_FIELDS);

    res.json({ application: app });
  } catch (err) {
    next(err);
  }
}

export async function listApplications(req, res, next) {
  try {
    const filter = { userId: req.user._id };
    if (req.query.status) {
      filter.status = req.query.status;
    }

    const applications = await Application.find(filter)
      .populate(POPULATE_FIELDS)
      .sort({ createdAt: -1 });

    res.json({ applications });
  } catch (err) {
    next(err);
  }
}

export async function getApplicationStats(req, res, next) {
  try {
    const quota = getRemainingQuota(req.user.sendQuota, env.DAILY_SEND_LIMIT);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const sentThisWeek = await Application.countDocuments({
      userId: req.user._id,
      status: 'sent',
      sentAt: { $gte: sevenDaysAgo },
    });

    res.json({ quota, sentThisWeek });
  } catch (err) {
    next(err);
  }
}

export async function updateApplication(req, res, next) {
  try {
    const app = await Application.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!app) {
      throw new AppError(404, 'Draft not found', 'NOT_FOUND');
    }
    if (app.status !== 'draft' && app.status !== 'failed') {
      throw new AppError(
        400,
        'Only draft or failed applications can be edited.',
        'INVALID_STATUS'
      );
    }

    if (req.body.subject !== undefined) app.subject = req.body.subject;
    if (req.body.coverLetter !== undefined) app.coverLetter = req.body.coverLetter;
    if (req.body.role !== undefined) app.role = req.body.role;

    await app.save();
    await app.populate(POPULATE_FIELDS);

    res.json({ application: app });
  } catch (err) {
    next(err);
  }
}

export async function sendApplication(req, res, next) {
  let lockedApp = null;
  let reservedToday = null;
  let sendSucceeded = false;

  try {
    const application = await Application.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });

    const user = await User.findById(req.user._id).select('+gmail.refreshTokenEnc');
    const contact = application
      ? await Contact.findById(application.contactId)
      : null;

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    let recentSentToSameHr = null;
    if (contact) {
      const sameEmailContacts = await Contact.find({
        hrEmail: contact.hrEmail,
      }).select('_id');
      const contactIds = sameEmailContacts.map((c) => c._id);
      recentSentToSameHr = await Application.findOne({
        userId: req.user._id,
        contactId: { $in: contactIds },
        status: 'sent',
        sentAt: { $gte: thirtyDaysAgo },
      });
    }

    checkSendPreconditions({
      user,
      application,
      contact,
      recentSentToSameHr,
      dailyLimit: env.DAILY_SEND_LIMIT,
    });

    const resume = await Resume.findOne({
      _id: application.resumeId,
      userId: req.user._id,
    }).select('+gridFsFileId +filePath');

    if (!resume) {
      throw new AppError(
        400,
        'Attached CV was deleted. Please create a new draft with an active CV.',
        'RESUME_NOT_FOUND'
      );
    }

    await validateRecipientMx(contact.hrEmail);

    // Atomically claim the application so concurrent clicks cannot send twice
    lockedApp = await Application.findOneAndUpdate(
      {
        _id: application._id,
        userId: req.user._id,
        status: { $in: ['draft', 'failed'] },
      },
      { $set: { status: 'sending', error: '' } },
      { new: true }
    );

    if (!lockedApp) {
      throw new AppError(
        409,
        'Application is already sent or sending.',
        'ALREADY_SENDING'
      );
    }

    // Atomically reserve daily quota before sending
    const now = new Date();
    const quotaAfterReserve = await reserveDailyQuota(
      User,
      user._id,
      env.DAILY_SEND_LIMIT,
      now
    );
    reservedToday = quotaAfterReserve.date;

    const refreshToken = decryptToken(user.gmail.refreshTokenEnc);
    const includeFooter = req.body?.includeFooter !== false;
    const baseBody = (lockedApp.coverLetter || '').trim();
    const finalBody = includeFooter
      ? `${baseBody}\n\n---\nSent via CV-Pulse.`
      : baseBody;

    const attachmentBuffer = resume.gridFsFileId
      ? await readBufferFromGridFS(resume.gridFsFileId)
      : await fsPromises.readFile(resume.filePath);

    let messageId;
    try {
      messageId = await sendViaGmail({
        refreshToken,
        fromName: user.name,
        fromEmail: user.email,
        toEmail: contact.hrEmail,
        subject: lockedApp.subject,
        bodyText: finalBody,
        attachmentBuffer,
        attachmentFilename: resume.filename,
        attachmentMimeType: resume.mimeType,
      });
    } catch (gmailErr) {
      const rawMsg =
        gmailErr?.response?.data?.error_description ||
        gmailErr?.response?.data?.error?.message ||
        gmailErr?.message ||
        'Gmail failed to send this message.';

      if (isBounceErrorMessage(rawMsg)) {
        await Contact.findByIdAndUpdate(contact._id, {
          $set: { status: 'bounced' },
        });
      }

      if (
        rawMsg.toLowerCase().includes('invalid_grant') ||
        rawMsg.toLowerCase().includes('revoked')
      ) {
        await User.findByIdAndUpdate(user._id, {
          $set: { 'gmail.connected': false },
          $unset: { 'gmail.refreshTokenEnc': 1 },
        });
        throw new AppError(
          401,
          'Your Gmail permission expired or was revoked. Please reconnect Gmail in Settings.',
          'GMAIL_REAUTH_REQUIRED'
        );
      }

      throw new AppError(502, `Gmail send failed: ${rawMsg}`, 'GMAIL_SEND_FAILED');
    }

    const sentAt = new Date();
    await Application.findByIdAndUpdate(lockedApp._id, {
      $set: {
        status: 'sent',
        gmailMessageId: messageId,
        sentAt,
        error: '',
      },
    });
    sendSucceeded = true;

    const updated = await Application.findById(lockedApp._id).populate(POPULATE_FIELDS);
    await logActivity({
      type: 'email_sent',
      user: req.user,
      result: 'success',
      req,
      meta: { companyName: contact.companyName, role: lockedApp.role },
    });
    res.json({ application: updated, quota: quotaAfterReserve });
  } catch (err) {
    if (lockedApp && !sendSucceeded) {
      await Application.findByIdAndUpdate(lockedApp._id, {
        $set: { status: 'failed', error: err.message || 'Send failed.' },
      }).catch(() => {});
      await logActivity({
        type: 'email_failed',
        user: req.user,
        result: 'failed',
        req,
        meta: { reason: err.code || 'SEND_FAILED' },
      });
    }
    if (reservedToday && !sendSucceeded) {
      await releaseDailyQuota(User, req.user._id, reservedToday).catch(() => {});
    }
    next(err);
  }
}

export async function deleteApplication(req, res, next) {
  try {
    const app = await Application.findOne({
      _id: req.params.id,
      userId: req.user._id,
    });
    if (!app) {
      throw new AppError(404, 'Draft not found', 'NOT_FOUND');
    }
    if (app.status === 'sent' || app.status === 'sending') {
      throw new AppError(
        400,
        'Sent applications cannot be deleted from history.',
        'CANNOT_DELETE_SENT'
      );
    }
    await app.deleteOne();
    res.json({ message: 'Draft deleted' });
  } catch (err) {
    next(err);
  }
}
