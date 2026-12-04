import { Router } from 'express';
import { z } from 'zod';
import { updateProfile } from '../controllers/profileController.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const educationSchema = z
  .object({
    degree: z.string().trim().max(120).optional().default(''),
    university: z.string().trim().max(150).optional().default(''),
    cgpa: z.number().min(0).max(100).optional(),
    cgpaScale: z.union([z.literal(4), z.literal(5), z.literal(100)]).default(4),
    graduationYear: z.number().int().min(1980).max(2035).optional(),
  })
  .refine(
    (edu) => edu.cgpa === undefined || edu.cgpa <= edu.cgpaScale,
    {
      message: 'CGPA/marks cannot exceed the selected scale',
      path: ['cgpa'],
    }
  );

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  targetRole: z.string().trim().max(100).optional(),
  preferredCities: z.array(z.string().trim().max(60)).max(15).optional(),
  education: educationSchema.optional(),
  experienceYears: z.number().min(0).max(50).optional(),
  skills: z.array(z.string().trim().max(60)).max(60).optional(),
});

router.put('/', requireAuth, validate({ body: updateProfileSchema }), updateProfile);

export default router;
