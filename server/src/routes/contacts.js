import { Router } from 'express';
import { z } from 'zod';
import {
  createContact,
  extractFromJobPost,
  importContactsCsv,
  listContacts,
  optOutContact,
  reportContact,
} from '../controllers/contactController.js';
import { requireAdmin } from '../middleware/admin.js';
import { requireAuth } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const httpUrlSchema = z
  .string()
  .trim()
  .url('Valid URL is required')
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

const listQuerySchema = z.object({
  city: z.string().trim().max(80).optional(),
  roleTag: z.string().trim().max(80).optional(),
  q: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(15),
});

const createContactSchema = z.object({
  companyName: z.string().trim().min(2).max(150),
  city: z.string().trim().min(2).max(80),
  hrEmail: z.string().trim().email('Valid HR email is required').toLowerCase(),
  website: optionalHttpUrlSchema,
  careersUrl: optionalHttpUrlSchema,
  sourceUrl: httpUrlSchema,
  roleTags: z.array(z.string().trim().max(80)).max(15).default([]),
  notes: z.string().trim().max(500).optional().default(''),
});

const csvImportSchema = z.object({
  csvText: z.string().trim().min(10).max(200000),
});

const extractJobSchema = z.object({
  jobText: z
    .string()
    .trim()
    .min(30, 'Please paste at least 30 characters of the job post')
    .max(12000),
});

const idParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid contact ID'),
});

const optOutBodySchema = z
  .object({
    reason: z.string().trim().max(300).optional(),
  })
  .optional();

router.use(requireAuth);

router.get('/', validate({ query: listQuerySchema }), listContacts);
router.post('/', validate({ body: createContactSchema }), createContact);
router.post('/import', requireAdmin, validate({ body: csvImportSchema }), importContactsCsv);
router.post(
  '/extract-job',
  aiLimiter,
  validate({ body: extractJobSchema }),
  extractFromJobPost
);
router.post(
  '/:id/report',
  validate({ params: idParamSchema, body: optOutBodySchema }),
  reportContact
);
router.post(
  '/:id/opt-out',
  requireAdmin,
  validate({ params: idParamSchema, body: optOutBodySchema }),
  optOutContact
);

export default router;
