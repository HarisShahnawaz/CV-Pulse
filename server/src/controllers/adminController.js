import { AppError } from '../middleware/error.js';
import { Contact } from '../models/Contact.js';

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
    res.json({ message: 'Contact deleted.' });
  } catch (err) {
    next(err);
  }
}
