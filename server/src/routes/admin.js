import { Router } from 'express';
import { z } from 'zod';
import {
  adminOptOutContact,
  approveContact,
  approveContactsBulk,
  deleteAdminContact,
  dismissReports,
  getAdminTraffic,
  listAdminContacts,
  listAdminFeedback,
  listAdminHistory,
  listAdminUsers,
  rejectContact,
  resolveAdminFeedback,
  updateAdminContact,
  updateUserRole,
  updateUserStatus,
} from '../controllers/adminController.js';
import {
  requireModeratorOrAdmin,
  requireSuperAdmin,
} from '../middleware/admin.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const idParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid contact ID'),
});

const listAdminQuerySchema = z.object({
  tab: z.enum(['pending', 'reported', 'all']).optional().default('all'),
  q: z.string().trim().max(120).optional().default(''),
});

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .optional()
  .refine(
    (u) => u === undefined || u === '' || /^https?:\/\//i.test(u),
    'URL must start with http:// or https://'
  );

const httpUrlSchema = z
  .string()
  .trim()
  .url('Valid URL is required')
  .refine((u) => /^https?:\/\//i.test(u), 'URL must start with http:// or https://');

const updateContactSchema = z.object({
  companyName: z.string().trim().min(2).max(150).optional(),
  city: z.string().trim().min(2).max(80).optional(),
  hrEmail: z.string().trim().email('Valid HR email is required').toLowerCase().optional(),
  website: optionalHttpUrlSchema,
  careersUrl: optionalHttpUrlSchema,
  sourceUrl: httpUrlSchema.optional(),
  roleTags: z.array(z.string().trim().max(80)).max(15).optional(),
  notes: z.string().trim().max(500).optional(),
  status: z.enum(['pending', 'active', 'bounced', 'opted_out']).optional(),
});

const optOutBodySchema = z
  .object({
    reason: z.string().trim().max(300).optional(),
  })
  .optional();

const bulkIdsSchema = z.object({
  ids: z
    .array(z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid contact ID'))
    .min(1, 'Select at least one contact')
    .max(200),
});

const listUsersQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(''),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15),
});

const userRoleSchema = z.object({
  role: z.enum(['user', 'moderator', 'super_admin']),
});

const userStatusSchema = z.object({
  status: z.enum(['active', 'suspended']),
});

const listHistoryQuerySchema = z.object({
  user: z.string().trim().max(120).optional().default(''),
  type: z.string().trim().max(60).optional().default(''),
  from: z.string().trim().max(40).optional().default(''),
  to: z.string().trim().max(40).optional().default(''),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});

const trafficQuerySchema = z.object({
  days: z.coerce.number().int().refine((v) => v === 7 || v === 30).default(7),
});

const feedbackQuerySchema = z.object({
  status: z.enum(['all', 'open', 'resolved']).optional().default('all'),
  q: z.string().trim().max(120).optional().default(''),
});

router.use(requireAuth);

router.get(
  '/contacts',
  requireModeratorOrAdmin,
  validate({ query: listAdminQuerySchema }),
  listAdminContacts
);
router.post(
  '/contacts/approve-bulk',
  requireModeratorOrAdmin,
  validate({ body: bulkIdsSchema }),
  approveContactsBulk
);
router.post(
  '/contacts/:id/approve',
  requireModeratorOrAdmin,
  validate({ params: idParamSchema }),
  approveContact
);
router.post(
  '/contacts/:id/reject',
  requireModeratorOrAdmin,
  validate({ params: idParamSchema }),
  rejectContact
);
router.post(
  '/contacts/:id/opt-out',
  requireModeratorOrAdmin,
  validate({ params: idParamSchema, body: optOutBodySchema }),
  adminOptOutContact
);
router.post(
  '/contacts/:id/dismiss-reports',
  requireModeratorOrAdmin,
  validate({ params: idParamSchema }),
  dismissReports
);
router.put(
  '/contacts/:id',
  requireModeratorOrAdmin,
  validate({ params: idParamSchema, body: updateContactSchema }),
  updateAdminContact
);
router.delete(
  '/contacts/:id',
  requireModeratorOrAdmin,
  validate({ params: idParamSchema }),
  deleteAdminContact
);

router.get(
  '/users',
  requireSuperAdmin,
  validate({ query: listUsersQuerySchema }),
  listAdminUsers
);
router.patch(
  '/users/:id/role',
  requireSuperAdmin,
  validate({ params: idParamSchema, body: userRoleSchema }),
  updateUserRole
);
router.patch(
  '/users/:id/status',
  requireSuperAdmin,
  validate({ params: idParamSchema, body: userStatusSchema }),
  updateUserStatus
);

router.get(
  '/history',
  requireSuperAdmin,
  validate({ query: listHistoryQuerySchema }),
  listAdminHistory
);

router.get(
  '/traffic',
  requireSuperAdmin,
  validate({ query: trafficQuerySchema }),
  getAdminTraffic
);

router.get(
  '/feedback',
  requireModeratorOrAdmin,
  validate({ query: feedbackQuerySchema }),
  listAdminFeedback
);
router.patch(
  '/feedback/:id/resolve',
  requireModeratorOrAdmin,
  validate({ params: idParamSchema }),
  resolveAdminFeedback
);

export default router;
