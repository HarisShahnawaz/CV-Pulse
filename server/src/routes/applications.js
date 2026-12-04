import { Router } from 'express';
import { z } from 'zod';
import {
  createDraft,
  deleteApplication,
  getApplicationStats,
  listApplications,
  regenerateDraft,
  sendApplication,
  updateApplication,
} from '../controllers/applicationController.js';
import { requireAuth } from '../middleware/auth.js';
import { aiLimiter, sendLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const idParamSchema = z.object({
  id: z.string().regex(objectIdRegex, 'Invalid application ID'),
});

const createDraftSchema = z.object({
  contactId: z.string().regex(objectIdRegex, 'Invalid contact ID'),
  resumeId: z.string().regex(objectIdRegex, 'Invalid resume ID').optional(),
  role: z.string().trim().min(2).max(120),
  tone: z.enum(['professional', 'concise', 'enthusiastic']).optional(),
});

const listQuerySchema = z.object({
  status: z.enum(['draft', 'sending', 'sent', 'failed']).optional(),
});

const updateApplicationSchema = z.object({
  role: z.string().trim().min(2).max(120).optional(),
  subject: z.string().trim().min(2).max(200).optional(),
  coverLetter: z.string().trim().max(8000).optional(),
});

const regenerateSchema = z
  .object({
    tone: z.enum(['professional', 'concise', 'enthusiastic']).default('professional'),
  })
  .optional();

const sendBodySchema = z
  .object({
    includeFooter: z.boolean().optional(),
  })
  .optional();

router.use(requireAuth);

router.get('/stats', getApplicationStats);
router.get('/', validate({ query: listQuerySchema }), listApplications);
router.post('/draft', aiLimiter, validate({ body: createDraftSchema }), createDraft);
router.post(
  '/:id/regenerate',
  aiLimiter,
  validate({ params: idParamSchema, body: regenerateSchema }),
  regenerateDraft
);
router.post(
  '/:id/send',
  sendLimiter,
  validate({ params: idParamSchema, body: sendBodySchema }),
  sendApplication
);
router.put(
  '/:id',
  validate({ params: idParamSchema, body: updateApplicationSchema }),
  updateApplication
);
router.delete('/:id', validate({ params: idParamSchema }), deleteApplication);

export default router;
