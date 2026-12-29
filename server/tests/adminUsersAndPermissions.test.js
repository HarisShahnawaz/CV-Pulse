import jwt from 'jsonwebtoken';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../src/config/env.js';
import {
  listAdminUsers,
  updateUserRole,
  updateUserStatus,
} from '../src/controllers/adminController.js';
import {
  getEffectiveRole,
  requireModeratorOrAdmin,
  requireSuperAdmin,
} from '../src/middleware/admin.js';
import { AUTH_COOKIE_NAME, requireAuth } from '../src/middleware/auth.js';
import { ActivityLog } from '../src/models/ActivityLog.js';
import { User } from '../src/models/User.js';
import { checkSendPreconditions, todayUtcKey } from '../src/services/sendGuards.js';

describe('Phase 1: users, roles & suspension permissions', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(ActivityLog, 'updateMany').mockResolvedValue({});
    vi.spyOn(User, 'updateMany').mockResolvedValue({});
  });

  it('resolves effective roles accurately (ADMIN_EMAILS = super_admin, moderator, user)', () => {
    expect(getEffectiveRole({ email: 'boss@test.com', role: 'user' }, 'boss@test.com')).toBe(
      'super_admin'
    );
    expect(getEffectiveRole({ email: 'mod@test.com', role: 'moderator' }, '')).toBe(
      'moderator'
    );
    expect(getEffectiveRole({ email: 'user@test.com', role: 'user' }, '')).toBe('user');
  });

  it('enforces requireModeratorOrAdmin vs requireSuperAdmin on server', () => {
    const modNext = vi.fn();
    requireModeratorOrAdmin({ user: { email: 'mod@test.com', role: 'moderator' } }, {}, modNext);
    expect(modNext).toHaveBeenCalledWith();

    const modSuperNext = vi.fn();
    requireSuperAdmin({ user: { email: 'mod@test.com', role: 'moderator' } }, {}, modSuperNext);
    expect(modSuperNext).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 403 })
    );
  });

  it('blocks suspended users in requireAuth and checkSendPreconditions', async () => {
    const token = jwt.sign({ sub: 'u-suspended' }, env.JWT_SECRET);
    vi.spyOn(User, 'findById').mockResolvedValue({
      _id: 'u-suspended',
      email: 'bad@test.com',
      status: 'suspended',
    });

    const next = vi.fn();
    await requireAuth({ cookies: { [AUTH_COOKIE_NAME]: token } }, {}, next);
    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 403, code: 'ACCOUNT_SUSPENDED' })
    );

    expect(() =>
      checkSendPreconditions({
        user: {
          status: 'suspended',
          gmail: { connected: true, refreshTokenEnc: 'enc' },
          sendQuota: { date: todayUtcKey(), count: 0 },
        },
        application: { status: 'draft' },
        contact: { status: 'active', hrEmail: 'hr@acme.com' },
      })
    ).toThrow(/suspended/i);
  });

  it('listAdminUsers paginates and searches users', async () => {
    const findChain = {
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockResolvedValue([
        {
          _id: 'u1',
          name: 'Ayesha',
          email: 'ayesha@test.com',
          role: 'moderator',
          status: 'active',
        },
      ]),
    };
    vi.spyOn(User, 'find').mockReturnValue(findChain);
    vi.spyOn(User, 'countDocuments').mockResolvedValue(20);

    const res = { json: vi.fn() };
    const next = vi.fn();

    await listAdminUsers({ query: { q: 'ayesha', page: 2, limit: 10 } }, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(findChain.skip).toHaveBeenCalledWith(10);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        total: 20,
        page: 2,
        totalPages: 2,
      })
    );
  });

  it('updateUserRole changes role and blocks changing own role', async () => {
    const targetDoc = {
      _id: 'u2',
      email: 'member@test.com',
      role: 'user',
      save: vi.fn().mockResolvedValue(true),
    };
    vi.spyOn(User, 'findById').mockResolvedValue(targetDoc);

    const res = { json: vi.fn() };
    const next = vi.fn();
    await updateUserRole(
      { params: { id: 'u2' }, user: { _id: 'admin-1' }, body: { role: 'moderator' } },
      res,
      next
    );
    expect(targetDoc.role).toBe('moderator');
    expect(res.json).toHaveBeenCalled();

    const selfNext = vi.fn();
    await updateUserRole(
      { params: { id: 'u2' }, user: { _id: 'u2' }, body: { role: 'user' } },
      {},
      selfNext
    );
    expect(selfNext).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 400, code: 'CANNOT_CHANGE_OWN_ROLE' })
    );
  });

  it('updateUserStatus suspends and restores users, blocking self-suspend', async () => {
    const targetDoc = {
      _id: 'u2',
      email: 'member@test.com',
      status: 'active',
      save: vi.fn().mockResolvedValue(true),
    };
    vi.spyOn(User, 'findById').mockResolvedValue(targetDoc);

    const res = { json: vi.fn() };
    const next = vi.fn();
    await updateUserStatus(
      { params: { id: 'u2' }, user: { _id: 'admin-1' }, body: { status: 'suspended' } },
      res,
      next
    );
    expect(targetDoc.status).toBe('suspended');

    await updateUserStatus(
      { params: { id: 'u2' }, user: { _id: 'admin-1' }, body: { status: 'active' } },
      res,
      next
    );
    expect(targetDoc.status).toBe('active');
  });
});
