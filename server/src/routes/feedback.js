import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { Feedback } from '../models/Feedback.js';

const router = Router();

const createFeedbackSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  message: z
    .string()
    .trim()
    .min(5, 'Please write at least 5 characters of feedback.')
    .max(2000),
});

router.post(
  '/',
  requireAuth,
  validate({ body: createFeedbackSchema }),
  async (req, res, next) => {
    try {
      const feedback = await Feedback.create({
        userId: req.user._id,
        userEmail: req.user.email,
        rating: req.body.rating,
        message: req.body.message,
      });

      res.status(201).json({ feedback });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
