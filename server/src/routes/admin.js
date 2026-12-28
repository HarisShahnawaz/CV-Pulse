import { Router } from 'express';
import { z } from 'zod';
import {
  adminOptOutContact,
  approveContact,
  approveContactsBulk,
  deleteAdminContact,
  dismissReports,
  listAdminContacts,
  rejectContact,
  updateAdminContact,
} from '../controllers/adminController.js';
import { requireAdmin } from '../middleware/admin.js';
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

router.use(requireAuth, requireAdmin);

router.get('/contacts', validate({ query: listAdminQuerySchema }), listAdminContacts);
router.post('/contacts/approve-bulk', validate({ body: bulkIdsSchema }), approveContactsBulk);
router.post('/contacts/:id/approve', validate({ params: idParamSchema }), approveContact);
router.post('/contacts/:id/reject', validate({ params: idParamSchema }), rejectContact);
router.post(
  '/contacts/:id/opt-out',
  validate({ params: idParamSchema, body: optOutBodySchema }),
  adminOptOutContact
);
router.post(
  '/contacts/:id/dismiss-reports',
  validate({ params: idParamSchema }),
  dismissReports
);
router.put(
  '/contacts/:id',
  validate({ params: idParamSchema, body: updateContactSchema }),
  updateAdminContact
);
router.delete('/contacts/:id', validate({ params: idParamSchema }), deleteAdminContact);

export default router;
