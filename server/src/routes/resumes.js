import { Router } from 'express';
import { z } from 'zod';
import {
  applyFixedCv,
  deleteResume,
  downloadResume,
  getFixContext,
  listResumes,
  previewFixedCv,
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

const fixPreviewSchema = z
  .object({
    targetRole: z.string().trim().max(100).optional(),
    confirmedSkills: z.array(z.string().trim().max(60)).max(30).default([]),
    missingDetails: z
      .object({
        projectDetails: z.string().trim().max(2000).optional(),
        internships: z.string().trim().max(2000).optional(),
        github: z.string().trim().max(300).optional(),
        linkedin: z.string().trim().max(300).optional(),
        portfolio: z.string().trim().max(300).optional(),
      })
      .optional(),
  })
  .optional();

const fixApplySchema = z.object({
  targetRole: z.string().trim().max(100).optional(),
  cv: z.object({
    summary: z.string().trim().max(2000).default(''),
    skills: z.array(z.string().trim().max(80)).max(80).default([]),
    education: z
      .array(
        z.object({
          degree: z.string().trim().max(150).default(''),
          institution: z.string().trim().max(150).default(''),
          year: z.string().trim().max(40).default(''),
          grade: z.string().trim().max(60).default(''),
        })
      )
      .default([]),
    experience: z
      .array(
        z.object({
          title: z.string().trim().max(150).default(''),
          company: z.string().trim().max(150).default(''),
          duration: z.string().trim().max(80).default(''),
          highlights: z.array(z.string().trim().max(400)).default([]),
        })
      )
      .default([]),
    projects: z
      .array(
        z.object({
          name: z.string().trim().max(150).default(''),
          tech: z.array(z.string().trim().max(60)).default([]),
          description: z.string().trim().max(1000).default(''),
          link: z.string().trim().max(300).default(''),
        })
      )
      .default([]),
    certifications: z.array(z.string().trim().max(200)).default([]),
    links: z.array(z.string().trim().max(300)).default([]),
  }),
});

const downloadQuerySchema = z.object({
  format: z.enum(['pdf', 'docx']).optional().default('pdf'),
});

router.use(requireAuth);

router.get('/', listResumes);
router.post('/', aiLimiter, uploadResumeSingle, uploadResume);
router.get('/:id/fix-context', validate({ params: idParamSchema }), getFixContext);
router.post(
  '/:id/fix-preview',
  aiLimiter,
  validate({ params: idParamSchema, body: fixPreviewSchema }),
  previewFixedCv
);
router.post(
  '/:id/fix-apply',
  aiLimiter,
  validate({ params: idParamSchema, body: fixApplySchema }),
  applyFixedCv
);
router.get(
  '/:id/download',
  validate({ params: idParamSchema, query: downloadQuerySchema }),
  downloadResume
);
router.patch('/:id/primary', validate({ params: idParamSchema }), setPrimaryResume);
router.delete('/:id', validate({ params: idParamSchema }), deleteResume);

export default router;
