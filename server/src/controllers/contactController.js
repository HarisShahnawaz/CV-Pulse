import { z } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../middleware/error.js';
import { Contact } from '../models/Contact.js';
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

function isCsvImportAuthorized(userEmail) {
  const admins = env.ADMIN_EMAILS.split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (admins.length > 0) {
    return admins.includes(userEmail.toLowerCase());
  }
  return !env.isProd;
}

export async function listContacts(req, res, next) {
  try {
    const { city, roleTag, q } = req.query;
    const filter = { status: { $ne: 'opted_out' } };

    if (city) {
      filter.city = new RegExp(`^${escapeRegex(city)}$`, 'i');
    }
    if (roleTag) {
      filter.roleTags = new RegExp(escapeRegex(roleTag), 'i');
    }
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [
        { companyName: rx },
        { city: rx },
        { roleTags: rx },
        { notes: rx },
      ];
    }

    const [contacts, cities, roleTags] = await Promise.all([
      Contact.find(filter).sort({ createdAt: -1 }).limit(200),
      Contact.distinct('city', { status: { $ne: 'opted_out' } }),
      Contact.distinct('roleTags', { status: { $ne: 'opted_out' } }),
    ]);

    res.json({
      contacts,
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

    const contact = await Contact.create({
      ...req.body,
      hrEmail,
      roleTags: [
        ...new Set(req.body.roleTags.map((t) => t.trim()).filter(Boolean)),
      ],
      addedBy: req.user._id,
      lastVerifiedAt: new Date(),
    });

    res.status(201).json({ contact });
  } catch (err) {
    next(err);
  }
}

export async function importContactsCsv(req, res, next) {
  try {
    if (!isCsvImportAuthorized(req.user.email)) {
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

    res.json({
      extracted,
      existingContact:
        existingContact && existingContact.status !== 'opted_out'
          ? existingContact
          : null,
      optedOut: existingContact?.status === 'opted_out',
    });
  } catch (err) {
    next(err);
  }
}

export async function optOutContact(req, res, next) {
  try {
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
