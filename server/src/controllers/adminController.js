import { isAdminEmail, serializeUser } from '../middleware/admin.js';
import { AppError } from '../middleware/error.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { Application } from '../models/Application.js';
import { Contact } from '../models/Contact.js';
import { DailyTraffic } from '../models/DailyTraffic.js';
import { Feedback } from '../models/Feedback.js';
import { User } from '../models/User.js';
import { logActivity, scrubExpiredIps } from '../services/activityLog.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listAdminContacts(req, res, next) {
  try {
    const { tab = 'all', q = '' } = req.query;
    const filter = {};

    if (tab === 'pending') {
      filter.status = 'pending';
    } else if (tab === 'reported') {
      filter['reports.0'] = { $exists: true };
      filter.status = { $ne: 'opted_out' };
    }

    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [
        { companyName: rx },
        { city: rx },
        { hrEmail: rx },
        { roleTags: rx },
      ];
    }

    const contacts = await Contact.find(filter)
      .populate('addedBy', 'name email')
      .populate('reports.userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(300);

    res.json({ contacts });
  } catch (err) {
    next(err);
  }
}

export async function approveContact(req, res, next) {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      throw new AppError(404, 'Contact not found', 'NOT_FOUND');
    }
    if (contact.status === 'opted_out') {
      throw new AppError(
        409,
        'Opted-out contacts cannot be approved.',
        'CONTACT_OPTED_OUT'
      );
    }

    contact.status = 'active';
    contact.lastVerifiedAt = new Date();
    await contact.save();

    await logActivity({
      type: 'admin_approve',
      user: req.user,
      meta: { companyName: contact.companyName, contactId: contact._id.toString() },
    });

    res.json({ contact });
  } catch (err) {
    next(err);
  }
}

export async function approveContactsBulk(req, res, next) {
  try {
    const { ids } = req.body;
    const result = await Contact.updateMany(
      { _id: { $in: ids }, status: 'pending' },
      { $set: { status: 'active', lastVerifiedAt: new Date() } }
    );

    res.json({
      approved: result.modifiedCount ?? result.nModified ?? 0,
    });
  } catch (err) {
    next(err);
  }
}

export async function rejectContact(req, res, next) {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      throw new AppError(404, 'Contact not found', 'NOT_FOUND');
    }
    await contact.deleteOne();
    await logActivity({
      type: 'admin_reject',
      user: req.user,
      meta: { companyName: contact.companyName },
    });
    res.json({ message: 'Pending contact rejected and removed.' });
  } catch (err) {
    next(err);
  }
}

export async function adminOptOutContact(req, res, next) {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      throw new AppError(404, 'Contact not found', 'NOT_FOUND');
    }

    contact.status = 'opted_out';
    if (req.body?.reason) {
      contact.notes = [contact.notes, `Admin opt-out: ${req.body.reason}`]
        .filter(Boolean)
        .join(' | ');
    }
    await contact.save();
    await logActivity({
      type: 'admin_opt_out',
      user: req.user,
      meta: { companyName: contact.companyName },
    });

    res.json({ contact });
  } catch (err) {
    next(err);
  }
}

export async function dismissReports(req, res, next) {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      throw new AppError(404, 'Contact not found', 'NOT_FOUND');
    }

    contact.reports = [];
    await contact.save();
    await logActivity({
      type: 'admin_dismiss_reports',
      user: req.user,
      meta: { companyName: contact.companyName },
    });

    res.json({ contact });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminContact(req, res, next) {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      throw new AppError(404, 'Contact not found', 'NOT_FOUND');
    }

    const {
      companyName,
      city,
      hrEmail,
      website,
      careersUrl,
      sourceUrl,
      roleTags,
      notes,
      status,
    } = req.body;

    if (hrEmail !== undefined) {
      const normalized = hrEmail.toLowerCase();
      if (normalized !== contact.hrEmail) {
        const duplicate = await Contact.findOne({ hrEmail: normalized });
        if (duplicate) {
          throw new AppError(
            409,
            'Another contact with this HR email already exists.',
            'DUPLICATE_CONTACT'
          );
        }
        contact.hrEmail = normalized;
      }
    }

    if (companyName !== undefined) contact.companyName = companyName;
    if (city !== undefined) contact.city = city;
    if (website !== undefined) contact.website = website;
    if (careersUrl !== undefined) contact.careersUrl = careersUrl;
    if (sourceUrl !== undefined) contact.sourceUrl = sourceUrl;
    if (notes !== undefined) contact.notes = notes;
    if (roleTags !== undefined) {
      contact.roleTags = [
        ...new Set(roleTags.map((t) => t.trim()).filter(Boolean)),
      ];
    }
    if (status !== undefined) {
      contact.status = status;
      if (status === 'active') {
        contact.lastVerifiedAt = new Date();
      }
    }

    await contact.save();
    await logActivity({
      type: 'admin_edit_contact',
      user: req.user,
      meta: { companyName: contact.companyName },
    });
    res.json({ contact });
  } catch (err) {
    next(err);
  }
}

export async function deleteAdminContact(req, res, next) {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      throw new AppError(404, 'Contact not found', 'NOT_FOUND');
    }
    await contact.deleteOne();
    await logActivity({
      type: 'admin_delete_contact',
      user: req.user,
      meta: { companyName: contact.companyName },
    });
    res.json({ message: 'Contact deleted.' });
  } catch (err) {
    next(err);
  }
}

export async function listAdminUsers(req, res, next) {
  try {
    await scrubExpiredIps();
    const { q = '', page = 1, limit = 15 } = req.query;
    const filter = {};
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ name: rx }, { email: rx }];
    }

    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 15));
    const skip = (safePage - 1) * safeLimit;

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(safeLimit),
      User.countDocuments(filter),
    ]);

    res.json({
      users: users.map((u) => serializeUser(u, { includeSecurityDevice: true })),
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateUserRole(req, res, next) {
  try {
    const target = await User.findById(req.params.id);
    if (!target) {
      throw new AppError(404, 'User not found', 'NOT_FOUND');
    }

    if (target._id.toString() === req.user._id.toString()) {
      throw new AppError(
        400,
        'You cannot change your own role.',
        'CANNOT_CHANGE_OWN_ROLE'
      );
    }

    if (isAdminEmail(target.email) && req.body.role !== 'super_admin') {
      throw new AppError(
        400,
        'Users listed in ADMIN_EMAILS are always super admins.',
        'ENV_SUPER_ADMIN_LOCKED'
      );
    }

    target.role = req.body.role;
    await target.save();

    await logActivity({
      type: 'admin_role_change',
      user: req.user,
      meta: { targetEmail: target.email, newRole: req.body.role },
    });

    res.json({ user: serializeUser(target) });
  } catch (err) {
    next(err);
  }
}

export async function updateUserStatus(req, res, next) {
  try {
    const target = await User.findById(req.params.id);
    if (!target) {
      throw new AppError(404, 'User not found', 'NOT_FOUND');
    }

    if (target._id.toString() === req.user._id.toString()) {
      throw new AppError(
        400,
        'You cannot suspend or change your own account status.',
        'CANNOT_SUSPEND_SELF'
      );
    }

    if (isAdminEmail(target.email) && req.body.status === 'suspended') {
      throw new AppError(
        400,
        'Super admins listed in ADMIN_EMAILS cannot be suspended.',
        'CANNOT_SUSPEND_SUPER_ADMIN'
      );
    }

    target.status = req.body.status;
    await target.save();

    await logActivity({
      type: req.body.status === 'suspended' ? 'admin_suspend_user' : 'admin_restore_user',
      user: req.user,
      req,
      meta: { targetEmail: target.email },
    });

    res.json({ user: serializeUser(target) });
  } catch (err) {
    next(err);
  }
}

export async function listAdminHistory(req, res, next) {
  try {
    await scrubExpiredIps();
    const { user = '', type = '', from = '', to = '', page = 1, limit = 25 } = req.query;
    const filter = {};

    if (user) {
      filter.userEmail = new RegExp(escapeRegex(user), 'i');
    }
    if (type) {
      filter.type = type;
    }
    if (from || to) {
      filter.createdAt = {};
      if (from) {
        const fromDate = new Date(from);
        if (!Number.isNaN(fromDate.getTime())) filter.createdAt.$gte = fromDate;
      }
      if (to) {
        const toDate = new Date(to);
        if (!Number.isNaN(toDate.getTime())) {
          toDate.setHours(23, 59, 59, 999);
          filter.createdAt.$lte = toDate;
        }
      }
      if (Object.keys(filter.createdAt).length === 0) {
        delete filter.createdAt;
      }
    }

    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(100, Math.max(1, Number(limit) || 25));
    const skip = (safePage - 1) * safeLimit;

    const [logs, total] = await Promise.all([
      ActivityLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(safeLimit),
      ActivityLog.countDocuments(filter),
    ]);

    res.json({
      logs,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdminTraffic(req, res, next) {
  try {
    const days = Number(req.query.days) === 30 ? 30 : 7;
    const now = new Date();
    const start = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (days - 1))
    );

    const dateKeys = [];
    for (let i = 0; i < days; i += 1) {
      const d = new Date(start.getTime() + i * 24 * 60 * 60 * 1000);
      dateKeys.push(d.toISOString().slice(0, 10));
    }

    const [trafficDocs, signupAgg, activeAgg, emailAgg] = await Promise.all([
      DailyTraffic.find({ date: { $in: dateKeys } }).lean(),
      User.aggregate([
        { $match: { createdAt: { $gte: start } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
      ]),
      User.aggregate([
        { $match: { lastActiveAt: { $gte: start } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$lastActiveAt' } },
            count: { $sum: 1 },
          },
        },
      ]),
      Application.aggregate([
        { $match: { status: 'sent', sentAt: { $gte: start } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$sentAt' } },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const trafficMap = new Map(trafficDocs.map((d) => [d.date, d]));
    const signupMap = new Map(signupAgg.map((d) => [d._id, d.count]));
    const activeMap = new Map(activeAgg.map((d) => [d._id, d.count]));
    const emailMap = new Map(emailAgg.map((d) => [d._id, d.count]));

    const series = dateKeys.map((date) => {
      const t = trafficMap.get(date);
      return {
        date,
        pageViews: t?.pageViews || 0,
        visitors: t?.uniqueVisitors || 0,
        signups: signupMap.get(date) || 0,
        activeUsers: activeMap.get(date) || 0,
        emailsSent: emailMap.get(date) || 0,
      };
    });

    const totals = series.reduce(
      (acc, item) => ({
        pageViews: acc.pageViews + item.pageViews,
        visitors: acc.visitors + item.visitors,
        signups: acc.signups + item.signups,
        activeUsers: acc.activeUsers + item.activeUsers,
        emailsSent: acc.emailsSent + item.emailsSent,
      }),
      { pageViews: 0, visitors: 0, signups: 0, activeUsers: 0, emailsSent: 0 }
    );

    const deviceCounts = {};
    const osCounts = {};
    const browserCounts = {};

    const mergeCounts = (target, source) => {
      if (!source) return;
      const entries =
        source instanceof Map ? source.entries() : Object.entries(source);
      for (const [key, val] of entries) {
        target[key] = (target[key] || 0) + Number(val || 0);
      }
    };

    for (const doc of trafficDocs) {
      mergeCounts(deviceCounts, doc.deviceCounts);
      mergeCounts(osCounts, doc.osCounts);
      mergeCounts(browserCounts, doc.browserCounts);
    }

    const toSortedList = (mapObj) =>
      Object.entries(mapObj)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count);

    res.json({
      days,
      totals,
      series,
      deviceBreakdown: toSortedList(deviceCounts),
      osBreakdown: toSortedList(osCounts),
      browserBreakdown: toSortedList(browserCounts),
    });
  } catch (err) {
    next(err);
  }
}

export async function listAdminFeedback(req, res, next) {
  try {
    const { status = 'all', q = '' } = req.query;
    const filter = {};
    if (status === 'open' || status === 'resolved') {
      filter.status = status;
    }
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ userEmail: rx }, { message: rx }];
    }

    const items = await Feedback.find(filter)
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(200);

    res.json({ feedback: items });
  } catch (err) {
    next(err);
  }
}

export async function resolveAdminFeedback(req, res, next) {
  try {
    const item = await Feedback.findById(req.params.id);
    if (!item) {
      throw new AppError(404, 'Feedback not found', 'NOT_FOUND');
    }

    item.status = 'resolved';
    item.resolvedAt = new Date();
    await item.save();

    await logActivity({
      type: 'admin_feedback_resolve',
      user: req.user,
      meta: { feedbackId: item._id.toString() },
    });

    res.json({ feedback: item });
  } catch (err) {
    next(err);
  }
}
