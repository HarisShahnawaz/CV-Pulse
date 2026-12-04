import { Router } from 'express';
import { z } from 'zod';
import { getLatestScore, runScoreForResume } from '../controllers/scoreController.js';
import { requireAuth } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const resumeIdParamSchema = z.object({
  resumeId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid resume ID'),
});

const scoreBodySchema = z
  .object({
    targetRole: z.string().trim().max(100).optional(),
  })
  .optional();

router.use(requireAuth);

router.get('/latest', getLatestScore);
router.post(
  '/:resumeId',
  aiLimiter,
  validate({ params: resumeIdParamSchema, body: scoreBodySchema }),
  runScoreForResume
);

export default router;
