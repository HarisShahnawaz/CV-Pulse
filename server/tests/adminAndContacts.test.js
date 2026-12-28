import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isAdminEmail, requireAdmin } from '../src/middleware/admin.js';
import {
  approveContact,
  dismissReports,
  rejectContact,
} from '../src/controllers/adminController.js';
import {
  createContact,
  listContacts,
  optOutContact,
  reportContact,
} from '../src/controllers/contactController.js';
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
      limit: vi.fn().mockResolvedValue([]),
    };
    const findSpy = vi.spyOn(Contact, 'find').mockReturnValue(findChain);
    vi.spyOn(Contact, 'distinct').mockResolvedValue([]);

    const res = { json: vi.fn() };
    const next = vi.fn();

    await listContacts(
      {
        user: { _id: 'user-1', hiddenContacts: ['hidden-1'] },
        query: {},
      },
      res,
      next
    );

    expect(next).not.toHaveBeenCalled();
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
});
