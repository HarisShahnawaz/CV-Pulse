import { Router } from 'express';
import {
  connectGmail,
  disconnectGmail,
  gmailCallback,
} from '../controllers/gmailController.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.use(requireAuth);

router.get('/connect', authLimiter, connectGmail);
router.get('/callback', authLimiter, gmailCallback);
router.post('/disconnect', disconnectGmail);

export default router;
