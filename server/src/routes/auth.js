import { Router } from 'express';
import { z } from 'zod';
import {
  getMe,
  googleCallback,
  handleGoogleAuthPost,
  logout,
  startGoogleAuthRedirect,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const googlePostBodySchema = z
  .object({
    code: z.string().min(1).optional(),
    state: z.string().min(1).optional(),
  })
  .optional();

router.post('/google', authLimiter, validate({ body: googlePostBodySchema }), handleGoogleAuthPost);
router.get('/google', authLimiter, startGoogleAuthRedirect);
router.get('/google/callback', authLimiter, googleCallback);
router.post('/logout', logout);
router.get('/me', requireAuth, getMe);

export default router;
