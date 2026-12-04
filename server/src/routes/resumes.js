import { Router } from 'express';
import { z } from 'zod';
import {
  deleteResume,
  listResumes,
  setPrimaryResume,
  uploadResume,
} from '../controllers/resumeController.js';
import { requireAuth } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { uploadResumeSingle } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const idParamSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid resume ID'),
});

router.use(requireAuth);

router.get('/', listResumes);
router.post('/', aiLimiter, uploadResumeSingle, uploadResume);
router.patch('/:id/primary', validate({ params: idParamSchema }), setPrimaryResume);
router.delete('/:id', validate({ params: idParamSchema }), deleteResume);

export default router;
