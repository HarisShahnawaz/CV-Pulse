import { z } from 'zod';
import { getEffectiveRole } from '../middleware/admin.js';
import { AppError } from '../middleware/error.js';
import { Contact } from '../models/Contact.js';
import { User } from '../models/User.js';
import { extractJobPost } from '../services/jobExtractor.js';
import { parseCsv } from '../utils/csv.js';

const httpUrlSchema = z
  .string()
  .trim()
  .url()
  .refine((u) => /^https?:\/\//i.test(u), 'URL must start with http:// or https://');

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .optional()
  .default('')
  .refine(
    (u) => u === '' || /^https?:\/\//i.test(u),
    'URL must start with http:// or https://'
  );

const csvRowSchema = z.object({
  companyName: z.string().trim().min(2).max(150),
  city: z.string().trim().min(2).max(80),
  hrEmail: z.string().trim().email().toLowerCase(),
  website: optionalHttpUrlSchema,
  careersUrl: optionalHttpUrlSchema,
  sourceUrl: httpUrlSchema,
  roleTags: z.array(z.string().trim().max(80)).max(15).default([]),
});

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listContacts(req, res, next) {
  try {
    const { city, roleTag, q, page = 1, limit = 15 } = req.query;
    const hiddenIds = req.user.hiddenContacts || [];

    const visibilityFilter = {
      _id: { $nin: hiddenIds },
      $or: [
        { status: 'active' },
        { status: 'pending', addedBy: req.user._id },
      ],
    };

    const andClauses = [visibilityFilter];

    if (city) {
      andClauses.push({ city: new RegExp(`^${escapeRegex(city)}$`, 'i') });
    }
    if (roleTag) {
      andClauses.push({ roleTags: new RegExp(escapeRegex(roleTag), 'i') });
    }
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      andClauses.push({
        $or: [
          { companyName: rx },
          { city: rx },
          { roleTags: rx },
          { notes: rx },
        ],
      });
    }

    const filter = andClauses.length === 1 ? visibilityFilter : { $and: andClauses };
    const safePage = Math.max(1, Number(page) || 1);
    const safeLimit = Math.min(50, Math.max(1, Number(limit) || 15));
    const skip = (safePage - 1) * safeLimit;

    const [contacts, total, cities, roleTags] = await Promise.all([
      Contact.find(filter).sort({ createdAt: -1 }).skip(skip).limit(safeLimit),
      Contact.countDocuments(filter),
      Contact.distinct('city', visibilityFilter),
      Contact.distinct('roleTags', visibilityFilter),
    ]);

    res.json({
      contacts,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
      filters: {
        cities: cities.filter(Boolean).sort(),
        roleTags: roleTags.filter(Boolean).sort(),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createContact(req, res, next) {
  try {
    const hrEmail = req.body.hrEmail.toLowerCase();
    const existing = await Contact.findOne({ hrEmail });

    if (existing) {
      if (existing.status === 'opted_out') {
        throw new AppError(
          409,
          'This HR email has opted out and cannot be added or contacted.',
          'CONTACT_OPTED_OUT'
        );
      }
      throw new AppError(
        409,
        'A contact with this HR email already exists in the directory.',
        'DUPLICATE_CONTACT'
      );
    }

    const role = getEffectiveRole(req.user);
    const status =
      role === 'super_admin' || role === 'moderator' ? 'active' : 'pending';

    const contact = await Contact.create({
      ...req.body,
      hrEmail,
      roleTags: [
        ...new Set(req.body.roleTags.map((t) => t.trim()).filter(Boolean)),
      ],
      status,
      addedBy: req.user._id,
      lastVerifiedAt: status === 'active' ? new Date() : undefined,
    });

    res.status(201).json({ contact });
  } catch (err) {
    next(err);
  }
}

export async function importContactsCsv(req, res, next) {
  try {
    const role = getEffectiveRole(req.user);
    if (role !== 'super_admin' && role !== 'moderator') {
      throw new AppError(
        403,
        'Admin privileges are required to import contacts via CSV.',
        'FORBIDDEN'
      );
    }

    const rows = parseCsv(req.body.csvText);
    if (rows.length < 2) {
      throw new AppError(
        400,
        'CSV must include a header row and at least one contact row.',
        'INVALID_CSV'
      );
    }

    const headers = rows[0].map((h) => h.trim());
    const requiredCols = ['companyName', 'city', 'hrEmail', 'sourceUrl'];
    for (const col of requiredCols) {
      if (!headers.includes(col)) {
        throw new AppError(
          400,
          `Missing required CSV column: ${col}`,
          'INVALID_CSV_HEADERS'
        );
      }
    }

    const indexOf = Object.fromEntries(headers.map((h, i) => [h, i]));
    let imported = 0;
    let skipped = 0;
    const errors = [];

    for (let r = 1; r < rows.length; r += 1) {
      const cells = rows[r];
      const get = (col) =>
        indexOf[col] !== undefined ? (cells[indexOf[col]] || '').trim() : '';

      const rawRoleTags = get('roleTags')
        .split(/[;|]/)
        .map((t) => t.trim())
        .filter(Boolean);

      const parsed = csvRowSchema.safeParse({
        companyName: get('companyName'),
        city: get('city'),
        hrEmail: get('hrEmail'),
        website: get('website'),
        careersUrl: get('careersUrl'),
        sourceUrl: get('sourceUrl'),
        roleTags: rawRoleTags,
      });

      if (!parsed.success) {
        skipped += 1;
        errors.push(`Row ${r + 1}: ${parsed.error.issues[0]?.message || 'Invalid data'}`);
        continue;
      }

      const existing = await Contact.findOne({ hrEmail: parsed.data.hrEmail });
      if (existing) {
        skipped += 1;
        if (existing.status === 'opted_out') {
          errors.push(`Row ${r + 1}: ${parsed.data.hrEmail} is opted out`);
        }
        continue;
      }

      await Contact.create({
        ...parsed.data,
        status: 'active',
        addedBy: req.user._id,
        lastVerifiedAt: new Date(),
      });
      imported += 1;
    }

    res.json({ imported, skipped, errors: errors.slice(0, 10) });
  } catch (err) {
    next(err);
  }
}

export async function extractFromJobPost(req, res, next) {
  try {
    const extracted = await extractJobPost(req.body.jobText);

    let existingContact = null;
    if (extracted.hrEmail) {
      existingContact = await Contact.findOne({ hrEmail: extracted.hrEmail });
    }

    const hiddenIds = new Set(
      (req.user.hiddenContacts || []).map((id) => id.toString())
    );
    const isVisibleActive =
      existingContact &&
      existingContact.status === 'active' &&
      !hiddenIds.has(existingContact._id.toString());

    res.json({
      extracted,
      existingContact: isVisibleActive ? existingContact : null,
      optedOut: existingContact?.status === 'opted_out',
    });
  } catch (err) {
    next(err);
  }
}

export async function reportContact(req, res, next) {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      throw new AppError(404, 'Contact not found', 'NOT_FOUND');
    }

    const reason = (req.body?.reason || '').trim();
    const userIdStr = req.user._id.toString();

    const existingReport = (contact.reports || []).find(
      (r) => r.userId?.toString() === userIdStr
    );
    if (existingReport) {
      if (reason) existingReport.reason = reason;
      existingReport.createdAt = new Date();
    } else {
      contact.reports.push({
        userId: req.user._id,
        reason: reason || 'Reported from directory',
        createdAt: new Date(),
      });
    }

    await Promise.all([
      contact.save(),
      User.findByIdAndUpdate(req.user._id, {
        $addToSet: { hiddenContacts: contact._id },
      }),
    ]);

    res.json({
      message: 'Contact hidden from your directory and flagged for admin review.',
    });
  } catch (err) {
    next(err);
  }
}

export async function optOutContact(req, res, next) {
  try {
    const role = getEffectiveRole(req.user);
    if (role !== 'super_admin' && role !== 'moderator') {
      throw new AppError(
        403,
        'Admin privileges are required to opt out a contact for everyone.',
        'FORBIDDEN'
      );
    }

    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      throw new AppError(404, 'Contact not found', 'NOT_FOUND');
    }

    contact.status = 'opted_out';
    if (req.body?.reason) {
      contact.notes = [contact.notes, `Opt-out/report: ${req.body.reason}`]
        .filter(Boolean)
        .join(' | ');
    }
    await contact.save();

    res.json({ message: 'Contact marked as opted out and removed from future emails.' });
  } catch (err) {
    next(err);
  }
}
