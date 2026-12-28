import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getFixContext,
} from '../src/controllers/resumeController.js';
import { Resume } from '../src/models/Resume.js';
import {
  buildFixContext,
  generateAtsDocxBuffer,
  generateAtsPdfBuffer,
  validateRewrittenFacts,
} from '../src/services/cvFixer.js';

describe('cvFixer factuality guard & context', () => {
  const baseAllowed = {
    sourceText:
      'Built MERN app at TechCorp Lahore (2024). CGPA 3.4/4.0. React Node.js MongoDB.',
    allowedSkills: new Set(['react', 'node.js', 'mongodb']),
    allowedCompanies: new Set(['techcorp']),
    allowedNumbers: new Set(['2024', '3.4', '4.0']),
  };

  it('rejects invented companies', () => {
    const res = validateRewrittenFacts({
      ...baseAllowed,
      rewritten: {
        summary: 'Developer',
        skills: ['React'],
        experience: [{ title: 'Dev', company: 'Google', duration: '2024', highlights: [] }],
        projects: [],
        education: [],
      },
    });
    expect(res.valid).toBe(false);
    expect(res.reason).toMatch(/company/i);
  });

  it('rejects invented skills not confirmed by the user', () => {
    const res = validateRewrittenFacts({
      ...baseAllowed,
      rewritten: {
        summary: 'Developer',
        skills: ['React', 'Kubernetes'],
        experience: [],
        projects: [],
        education: [],
      },
    });
    expect(res.valid).toBe(false);
    expect(res.reason).toMatch(/skill/i);
  });

  it('rejects invented numbers or metrics', () => {
    const res = validateRewrittenFacts({
      ...baseAllowed,
      rewritten: {
        summary: 'Improved API latency by 45% across 10000 users',
        skills: ['React'],
        experience: [],
        projects: [],
        education: [],
      },
    });
    expect(res.valid).toBe(false);
    expect(res.reason).toMatch(/number/i);
  });

  it('passes when summary, companies, skills, and numbers match source facts', () => {
    const res = validateRewrittenFacts({
      ...baseAllowed,
      rewritten: {
        summary: 'Engineered React and Node.js modules at TechCorp in 2024.',
        skills: ['React', 'Node.js', 'MongoDB'],
        experience: [
          {
            title: 'Intern',
            company: 'TechCorp',
            duration: '2024',
            highlights: ['Developed React UI components.'],
          },
        ],
        projects: [],
        education: [{ degree: 'BSCS', institution: 'FAST', year: '2024', grade: '3.4/4.0' }],
      },
    });
    expect(res.valid).toBe(true);
  });

  it('buildFixContext suggests only missing role skills and flags missing fields', () => {
    const ctx = buildFixContext({
      user: { targetRole: 'MERN Stack Developer', skills: ['React'], experienceYears: 0 },
      resume: {
        rawText: 'React developer with BSCS',
        parsed: { skills: ['React'], projects: [], experience: [], links: [] },
      },
      report: { gaps: ['Missing Express'], fixes: [] },
    });

    expect(ctx.suggestedSkills).not.toContain('react');
    expect(ctx.suggestedSkills.length).toBeGreaterThan(0);
    expect(ctx.missingFields.needsGithub).toBe(true);
    expect(ctx.missingFields.needsProjectDetails).toBe(true);
    expect(ctx.missingFields.needsInternships).toBe(true);
  });

  it('generates valid non-empty ATS PDF and DOCX buffers', async () => {
    const cv = {
      summary: 'Final-year CS student.',
      skills: ['React', 'Node.js'],
      experience: [],
      projects: [{ name: 'CV-Pulse', tech: ['React'], description: 'Built ATS scorer.', link: '' }],
      education: [{ degree: 'BSCS', institution: 'FAST', year: '2025', grade: '3.5/4.0' }],
      certifications: [],
      links: ['https://github.com/test'],
    };

    const [pdfBuf, docxBuf] = await Promise.all([
      generateAtsPdfBuffer({ user: { name: 'Ayesha', email: 'ayesha@example.com' }, cv }),
      generateAtsDocxBuffer({ user: { name: 'Ayesha', email: 'ayesha@example.com' }, cv }),
    ]);

    expect(pdfBuf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(docxBuf[0]).toBe(0x50);
    expect(docxBuf[1]).toBe(0x4b);
  });
});

describe('cvFixer ownership enforcement', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns 404 when a user requests another user CV in getFixContext', async () => {
    vi.spyOn(Resume, 'findOne').mockReturnValue({
      select: vi.fn().mockResolvedValue(null),
    });

    const next = vi.fn();
    await getFixContext(
      { params: { id: '507f1f77bcf86cd799439011' }, user: { _id: 'user-a' } },
      {},
      next
    );

    expect(next).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 404 })
    );
  });
});
