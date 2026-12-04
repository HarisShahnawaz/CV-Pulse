import { describe, expect, it } from 'vitest';
import {
  clamp,
  computeEducationScore,
  computeExperienceCodeScore,
  computePresentationCodeScore,
  computeSkillsMatchScore,
  normalizeSkill,
  resolveRoleEntry,
} from '../src/services/scoring.js';

describe('scoring deterministic helpers', () => {
  it('clamps values within bounds', () => {
    expect(clamp(-5, 0, 15)).toBe(0);
    expect(clamp(120, 1, 100)).toBe(100);
    expect(clamp(42, 1, 100)).toBe(42);
  });

  it('normalizes common skill aliases', () => {
    expect(normalizeSkill('ReactJS')).toBe('react');
    expect(normalizeSkill('NodeJS')).toBe('node.js');
    expect(normalizeSkill('TailwindCSS')).toBe('tailwind css');
    expect(normalizeSkill('Mongo')).toBe('mongodb');
  });

  it('normalizes CGPA across 4.0, 5.0, and 100% scales with degree bonus', () => {
    const cgpa4 = computeEducationScore(
      { degree: 'BS Computer Science', cgpa: 3.6, cgpaScale: 4 },
      []
    );
    expect(cgpa4.score).toBe(14);
    expect(cgpa4.max).toBe(15);

    const cgpa5 = computeEducationScore(
      { degree: 'BS Software Engineering', cgpa: 4.5, cgpaScale: 5 },
      []
    );
    expect(cgpa5.score).toBe(14);

    const pct = computeEducationScore(
      { degree: 'BS Information Technology', cgpa: 85, cgpaScale: 100 },
      []
    );
    expect(pct.score).toBe(13);

    const missing = computeEducationScore({ degree: '' }, []);
    expect(missing.score).toBe(6);
  });

  it('matches role skills using aliases and caps at max 25', () => {
    const res = computeSkillsMatchScore(
      'MERN Stack Developer',
      ['ReactJS', 'NodeJS', 'ExpressJS', 'Mongo', 'JS'],
      ['TypeScript', 'Redux', 'Tailwind', 'JWT', 'Git', 'Docker'],
      ''
    );
    expect(res.score).toBe(25);
    expect(res.matchedCore).toHaveLength(5);
    expect(res.missingCore).toHaveLength(0);
  });

  it('falls back gracefully for unknown roles', () => {
    const role = resolveRoleEntry('Quantum Blockchain Ninja');
    expect(role.roleName).toBe('Software Engineer (Fresher)');
  });

  it('gives freshers with strong projects a fair experience baseline', () => {
    const fresherStrong = computeExperienceCodeScore(
      0,
      [],
      [{ name: 'FYP' }, { name: 'E-commerce' }]
    );
    expect(fresherStrong.isFresher).toBe(true);
    expect(fresherStrong.codeScore).toBe(3);

    const experienced = computeExperienceCodeScore(2, [{ title: 'Dev' }], []);
    expect(experienced.isFresher).toBe(false);
    expect(experienced.codeScore).toBe(5);
  });

  it('detects GitHub, LinkedIn, and portfolio links', () => {
    const pres = computePresentationCodeScore(
      ['https://github.com/haris', 'https://linkedin.com/in/haris'],
      [{ link: 'https://haris.vercel.app' }],
      ''
    );
    expect(pres.hasGithub).toBe(true);
    expect(pres.hasLinkedin).toBe(true);
    expect(pres.hasPortfolio).toBe(true);
    expect(pres.codeScore).toBe(6);
  });
});
