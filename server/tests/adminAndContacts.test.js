import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isAdminEmail, requireAdmin } from '../src/middleware/admin.js';
import {
  approveContact,
  approveContactsBulk,
  dismissReports,
  rejectContact,
} from '../src/controllers/adminController.js';
import { classifyContactRow } from '../src/scripts/checkAndImportContacts.js';
import {
  createContact,
  listContacts,
  optOutContact,
  reportContact,
} from '../src/controllers/contactController.js';
import { ActivityLog } from '../src/models/ActivityLog.js';
import { Contact } from '../src/models/Contact.js';
import { User } from '../src/models/User.js';

describe('admin access rules', () => {
  it('returns false for everyone when ADMIN_EMAILS is empty', () => {
    expect(isAdminEmail('user@example.com', '')).toBe(false);
    expect(isAdminEmail('user@example.com', '   ')).toBe(false);
  });

  it('matches ADMIN_EMAILS case-insensitively with whitespace trimming', () => {
    expect(
      isAdminEmail('Admin@Example.com', ' other@test.com , admin@example.com ')
    ).toBe(true);
    expect(isAdminEmail('user@example.com', 'admin@example.com')).toBe(false);
  });

  it('blocks non-admin requests with 403 in requireAdmin', () => {
    const next = vi.fn();
    requireAdmin({ user: { email: 'regular@example.com' } }, {}, next);
    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0];
    expect(err.statusCode).toBe(403);
  });
});

describe('contact moderation & per-user reporting', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(ActivityLog, 'create').mockResolvedValue({});
  });

  it('creates pending contact for regular users', async () => {
    vi.spyOn(Contact, 'findOne').mockResolvedValue(null);
    const createSpy = vi
      .spyOn(Contact, 'create')
      .mockImplementation(async (doc) => doc);

    const res = { status: vi.fn().mockReturnThis(), json: vi.fn() };
    const next = vi.fn();

    await createContact(
      {
        user: { _id: 'u1', email: 'regular@example.com' },
        body: {
          companyName: 'Test Co',
          city: 'Lahore',
          hrEmail: 'hr@testco.pk',
          sourceUrl: 'https://testco.pk/careers',
          roleTags: ['React'],
        },
      },
      res,
      next
    );

    expect(next).not.toHaveBeenCalled();
    expect(createSpy).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'pending' })
    );
    expect(res.status).toHaveBeenCalledWith(201);
  });

  it('filters directory to approved contacts + own pending contacts excluding hiddenContacts', async () => {
    const findChain = {
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([]),
    };
    const findSpy = vi.spyOn(Contact, 'find').mockReturnValue(findChain);
    vi.spyOn(Contact, 'countDocuments').mockResolvedValue(25);
    vi.spyOn(Contact, 'distinct').mockResolvedValue([]);

    const res = { json: vi.fn() };
    const next = vi.fn();

    await listContacts(
      {
        user: { _id: 'user-1', hiddenContacts: ['hidden-1'] },
        query: { page: 2, limit: 10 },
      },
      res,
      next
    );

    expect(next).not.toHaveBeenCalled();
    expect(findChain.skip).toHaveBeenCalledWith(10);
    expect(findChain.limit).toHaveBeenCalledWith(10);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        total: 25,
        page: 2,
        limit: 10,
        totalPages: 3,
      })
    );
    expect(findSpy).toHaveBeenCalledWith({
      _id: { $nin: ['hidden-1'] },
      $or: [
        { status: 'active' },
        { status: 'pending', addedBy: 'user-1' },
      ],
    });
  });

  it('reportContact hides contact only for that user and adds report entry without opting out', async () => {
    const contactDoc = {
      _id: 'c1',
      status: 'active',
      reports: [],
      save: vi.fn().mockResolvedValue(true),
    };
    vi.spyOn(Contact, 'findById').mockResolvedValue(contactDoc);
    const userUpdateSpy = vi
      .spyOn(User, 'findByIdAndUpdate')
      .mockResolvedValue({});

    const res = { json: vi.fn() };
    const next = vi.fn();

    await reportContact(
      {
        params: { id: 'c1' },
        user: { _id: 'u1' },
        body: { reason: 'Wrong HR email' },
      },
      res,
      next
    );

    expect(next).not.toHaveBeenCalled();
    expect(contactDoc.status).toBe('active');
    expect(contactDoc.reports).toHaveLength(1);
    expect(contactDoc.reports[0].reason).toBe('Wrong HR email');
    expect(userUpdateSpy).toHaveBeenCalledWith('u1', {
      $addToSet: { hiddenContacts: 'c1' },
    });
  });

  it('blocks non-admin from global optOutContact', async () => {
    const next = vi.fn();
    await optOutContact(
      {
        params: { id: 'c1' },
        user: { email: 'regular@example.com' },
        body: {},
      },
      {},
      next
    );
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 403 })
    );
  });

  it('admin approveContact, dismissReports, and rejectContact work as expected', async () => {
    const contactDoc = {
      _id: 'c1',
      status: 'pending',
      reports: [{ userId: 'u1', reason: 'spam' }],
      save: vi.fn().mockResolvedValue(true),
      deleteOne: vi.fn().mockResolvedValue(true),
    };
    vi.spyOn(Contact, 'findById').mockResolvedValue(contactDoc);

    const res = { json: vi.fn() };
    const next = vi.fn();

    await approveContact({ params: { id: 'c1' } }, res, next);
    expect(contactDoc.status).toBe('active');

    await dismissReports({ params: { id: 'c1' } }, res, next);
    expect(contactDoc.reports).toEqual([]);

    await rejectContact({ params: { id: 'c1' } }, res, next);
    expect(contactDoc.deleteOne).toHaveBeenCalledTimes(1);
  });

  it('approveContactsBulk approves selected pending contacts', async () => {
    const updateSpy = vi
      .spyOn(Contact, 'updateMany')
      .mockResolvedValue({ modifiedCount: 2 });

    const res = { json: vi.fn() };
    const next = vi.fn();

    await approveContactsBulk({ body: { ids: ['c1', 'c2'] } }, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(updateSpy).toHaveBeenCalledWith(
      { _id: { $in: ['c1', 'c2'] }, status: 'pending' },
      expect.objectContaining({
        $set: expect.objectContaining({ status: 'active' }),
      })
    );
    expect(res.json).toHaveBeenCalledWith({ approved: 2 });
  });

  it('classifyContactRow marks found, not found, and dead domain accurately', async () => {
    const deadRes = await classifyContactRow(
      { hrEmail: 'hr@dead-domain.invalid', website: 'https://dead-domain.invalid' },
      {
        resolver: { resolveMx: async () => [] },
        fetchPage: async () => '',
      }
    );
    expect(deadRes).toBe('dead domain');

    const foundRes = await classifyContactRow(
      {
        hrEmail: 'careers@acme.pk',
        careersUrl: 'https://acme.pk/careers',
      },
      {
        resolver: { resolveMx: async () => [{ exchange: 'mx.acme.pk', priority: 10 }] },
        fetchPage: async () => '<html>Apply at <a href="mailto:careers@acme.pk">email</a></html>',
      }
    );
    expect(foundRes).toBe('found');

    const notFoundRes = await classifyContactRow(
      {
        hrEmail: 'careers@acme.pk',
        careersUrl: 'https://acme.pk/careers',
      },
      {
        resolver: { resolveMx: async () => [{ exchange: 'mx.acme.pk', priority: 10 }] },
        fetchPage: async () => '<html>No email listed here</html>',
      }
    );
    expect(notFoundRes).toBe('not found');
  });
});
