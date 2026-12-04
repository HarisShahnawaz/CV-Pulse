import { Router } from 'express';
import { deleteMyAccount } from '../controllers/userController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.delete('/me', requireAuth, deleteMyAccount);

export default router;
