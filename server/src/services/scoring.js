import crypto from 'node:crypto';
import fs from 'node:fs';
import { z } from 'zod';
import { generateStructuredJson } from './ai.js';

const roleSkillsData = JSON.parse(
  fs.readFileSync(new URL('../data/roleSkills.json', import.meta.url), 'utf8')
);

const RELEVANT_DEGREE_PATTERN =
  /\b(computer science|software engineering|information technology|computer engineering|data science|artificial intelligence|cyber\s?security|bscs|bsse|bsit|mcs|bsc|b\.?tech|be\b|cs|se|it)\b/i;

const STEM_DEGREE_PATTERN =
  /\b(engineering|mathematics|physics|statistics|electronics|telecom|bs|ms|bachelor|master)\b/i;

const aiScoreSchema = z.object({
  projectsScore: z.number().min(0).max(20),
  projectsNotes: z.string().min(1).max(400),
  experienceAiScore: z.number().min(0).max(10),
  experienceNotes: z.string().min(1).max(400),
  atsScore: z.number().min(0).max(15),
  atsNotes: z.string().min(1).max(400),
  presentationAiScore: z.number().min(0).max(4),
  presentationNotes: z.string().min(1).max(400),
  strengths: z.array(z.string().min(1)).min(1).max(6),
  gaps: z.array(z.string().min(1)).min(1).max(6),
  fixes: z
    .array(
      z.object({
        priority: z.enum(['high', 'medium', 'low']),
        text: z.string().min(1).max(300),
      })
    )
    .min(1)
    .max(6),
});

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function normalizeSkill(raw) {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  return roleSkillsData.aliases[cleaned] || cleaned;
}

export function hashText(text) {
  return crypto
    .createHash('sha256')
    .update(String(text || ''))
    .digest('hex');
}

export function hashProfile(user, targetRole) {
  const payload = {
    targetRole: String(targetRole || '').trim().toLowerCase(),
    degree: user?.education?.degree || '',
    cgpa: user?.education?.cgpa ?? null,
    cgpaScale: user?.education?.cgpaScale ?? 4,
    experienceYears: user?.experienceYears ?? 0,
    skills: [...(user?.skills || [])].map(normalizeSkill).sort(),
  };
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(payload))
    .digest('hex');
}

export function resolveRoleEntry(targetRole) {
  const query = String(targetRole || '').trim().toLowerCase();
  const entries = Object.entries(roleSkillsData.roles);

  const exact = entries.find(([name]) => name.toLowerCase() === query);
  if (exact) return { roleName: exact[0], ...exact[1] };

  const partial = entries.find(
    ([name]) =>
      query.includes(name.toLowerCase()) ||
      name.toLowerCase().includes(query) ||
      (query.includes('mern') && name.includes('MERN')) ||
      (query.includes('front') && name.includes('Frontend')) ||
      (query.includes('back') && name.includes('Backend')) ||
      (query.includes('full') && name.includes('Full Stack')) ||
      ((query.includes('qa') || query.includes('sqa') || query.includes('test')) &&
        name.includes('QA')) ||
      (query.includes('data') && name.includes('Data')) ||
      ((query.includes('mobile') || query.includes('flutter') || query.includes('react native')) &&
        name.includes('Mobile')) ||
      (query.includes('devops') && name.includes('DevOps')) ||
      ((query.includes('ui') || query.includes('ux') || query.includes('design')) &&
        name.includes('UI/UX'))
  );
  if (partial) return { roleName: partial[0], ...partial[1] };

  return {
    roleName: 'Software Engineer (Fresher)',
    ...roleSkillsData.roles['Software Engineer (Fresher)'],
  };
}

function parseGradeFallback(gradeText) {
  if (!gradeText) return null;
  const text = String(gradeText).trim();
  const pctMatch = text.match(/(\d{2,3}(?:\.\d+)?)\s*%/);
  if (pctMatch) {
    return { value: Number(pctMatch[1]), scale: 100 };
  }
  const slashMatch = text.match(/(\d(?:\.\d+)?)\s*\/\s*(\d(?:\.\d+)?)/);
  if (slashMatch) {
    const val = Number(slashMatch[1]);
    const scale = Number(slashMatch[2]);
    if (scale === 4 || scale === 5 || scale === 100) {
      return { value: val, scale };
    }
  }
  const num = Number(text);
  if (!Number.isNaN(num) && num > 0 && num <= 4) {
    return { value: num, scale: 4 };
  }
  return null;
}

export function computeEducationScore(userEducation = {}, parsedEducation = []) {
  const max = 15;
  let cgpa = userEducation.cgpa;
  let scale = userEducation.cgpaScale || 4;

  if (cgpa === undefined || cgpa === null) {
    const fallback = parseGradeFallback(parsedEducation[0]?.grade);
    if (fallback) {
      cgpa = fallback.value;
      scale = fallback.scale;
    }
  }

  let gradePoints = 6;
  let gradeNote = 'CGPA/marks not specified in profile (baseline applied).';
  if (cgpa !== undefined && cgpa !== null && scale > 0) {
    const normalized = clamp(cgpa / scale, 0, 1);
    gradePoints = Math.round(normalized * 12);
    gradeNote = `Academic score ${cgpa}/${scale} (${Math.round(normalized * 100)}%).`;
  }

  const degreeText = [
    userEducation.degree || '',
    ...parsedEducation.map((e) => e.degree || ''),
  ]
    .join(' ')
    .trim();

  let degreeBonus = 0;
  let degreeNote = 'No computing degree listed.';
  if (RELEVANT_DEGREE_PATTERN.test(degreeText)) {
    degreeBonus = 3;
    degreeNote = 'Relevant CS/SE/IT degree detected.';
  } else if (STEM_DEGREE_PATTERN.test(degreeText)) {
    degreeBonus = 2;
    degreeNote = 'STEM degree detected.';
  } else if (degreeText.length > 0) {
    degreeBonus = 1;
    degreeNote = 'Degree listed.';
  }

  const score = clamp(gradePoints + degreeBonus, 0, max);
  return {
    category: 'Education & marks',
    score,
    max,
    notes: `${gradeNote} ${degreeNote}`.trim(),
  };
}

export function computeSkillsMatchScore(
  targetRole,
  parsedSkills = [],
  userSkills = [],
  rawText = ''
) {
  const max = 25;
  const roleEntry = resolveRoleEntry(targetRole);
  const candidateSkills = new Set(
    [...parsedSkills, ...userSkills].map(normalizeSkill).filter(Boolean)
  );

  const lowerRaw = String(rawText || '').toLowerCase();
  const hasSkill = (skill) => {
    const norm = normalizeSkill(skill);
    if (candidateSkills.has(norm)) return true;
    const escaped = norm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(lowerRaw);
  };

  const matchedCore = roleEntry.core.filter(hasSkill);
  const missingCore = roleEntry.core.filter((s) => !matchedCore.includes(s));
  const matchedSupporting = roleEntry.supporting.filter(hasSkill);

  const coreDenom = Math.max(1, Math.min(roleEntry.core.length, 5));
  const supportDenom = Math.max(1, Math.min(roleEntry.supporting.length, 6));

  const coreScore = clamp(matchedCore.length / coreDenom, 0, 1) * 15;
  const supportScore =
    clamp(matchedSupporting.length / supportDenom, 0, 1) * 10;
  const score = clamp(Math.round(coreScore + supportScore), 0, max);

  const notesParts = [];
  if (matchedCore.length > 0) {
    notesParts.push(`Matched core: ${matchedCore.join(', ')}.`);
  }
  if (missingCore.length > 0) {
    notesParts.push(`Missing core: ${missingCore.join(', ')}.`);
  }
  if (matchedSupporting.length > 0) {
    notesParts.push(`Supporting: ${matchedSupporting.slice(0, 5).join(', ')}.`);
  }

  return {
    category: 'Skills match for target role',
    score,
    max,
    matchedCore,
    missingCore,
    matchedSupporting,
    notes:
      notesParts.join(' ') ||
      `Matched against ${roleEntry.roleName} skill expectations.`,
  };
}

export function computeExperienceCodeScore(
  experienceYears = 0,
  parsedExperience = [],
  parsedProjects = []
) {
  const years = Number(experienceYears) || 0;
  const expCount = parsedExperience.length;
  const projectCount = parsedProjects.length;
  const isFresher = years < 1 && expCount === 0;

  let codeScore = 1;
  if (years >= 2 || expCount >= 2) {
    codeScore = 5;
  } else if (years >= 1 || expCount >= 1) {
    codeScore = 4;
  } else if (projectCount >= 2) {
    // Freshers with strong projects/FYP receive a fair baseline
    codeScore = 3;
  }

  return { codeScore, isFresher };
}

export function computePresentationCodeScore(
  parsedLinks = [],
  parsedProjects = [],
  rawText = ''
) {
  const allText = [
    ...parsedLinks,
    ...parsedProjects.map((p) => p.link || ''),
    rawText,
  ].join(' ');

  const hasGithub = /github\.com\/[a-z0-9_.-]+/i.test(allText);
  const hasLinkedin = /linkedin\.com\/in\/[a-z0-9_.-]+/i.test(allText);
  const hasPortfolio =
    /(?:vercel\.app|netlify\.app|herokuapp\.com|github\.io|portfolio|https?:\/\/(?!github\.com|linkedin\.com)[a-z0-9.-]+\.[a-z]{2,})/i.test(
      allText
    );

  let codeScore = 0;
  if (hasGithub) codeScore += 2.5;
  if (hasLinkedin) codeScore += 2;
  if (hasPortfolio) codeScore += 1.5;

  return {
    codeScore: Math.round(codeScore),
    hasGithub,
    hasLinkedin,
    hasPortfolio,
  };
}

export async function scoreResume({ user, resume, targetRole }) {
  const role = targetRole || user.targetRole || 'Software Engineer (Fresher)';
  const parsed = resume.parsed || {};
  const rawText = resume.rawText || '';

  const educationCat = computeEducationScore(user.education, parsed.education);
  const skillsCat = computeSkillsMatchScore(
    role,
    parsed.skills,
    user.skills,
    rawText
  );
  const expCode = computeExperienceCodeScore(
    user.experienceYears,
    parsed.experience,
    parsed.projects
  );
  const presCode = computePresentationCodeScore(
    parsed.links,
    parsed.projects,
    rawText
  );

  const systemPrompt = `You are a candid technical recruiter evaluating CVs for Pakistani software houses and tech employers.
Return ONLY valid JSON with these exact keys:
{
  "projectsScore": number (integer 0 to 20),
  "projectsNotes": "string (1-2 sentences)",
  "experienceAiScore": number (integer 0 to 10),
  "experienceNotes": "string (1-2 sentences)",
  "atsScore": number (integer 0 to 15),
  "atsNotes": "string (1-2 sentences)",
  "presentationAiScore": number (integer 0 to 4),
  "presentationNotes": "string (1-2 sentences)",
  "strengths": ["string (2 to 4 concrete strengths)"],
  "gaps": ["string (2 to 4 concrete gaps)"],
  "fixes": [{ "priority": "high" | "medium" | "low", "text": "string (specific actionable fix)" }]
}
Rubric & Guidance:
- Projects (0-20): real-world relevance to "${role}", technical depth, live demos/GitHub links, measurable impact.
- Experience AI portion (0-10): relevance of internships/jobs. For freshers (${expCode.isFresher ? 'this candidate is a fresher' : 'has experience'}), DO NOT penalise heavily for 0 job years if their FYP/projects show real engineering depth.
- Resume quality & ATS format (0-15): clarity, section structure, strong action verbs, quantified results, concise length, contact details.
- Presentation AI portion (0-4): readability, link formatting, portfolio/GitHub clarity.
- For freshers, give practical advice tailored to final-year projects (FYP), internships, CGPA presentation, and what Pakistani software houses (Lahore/Karachi/Islamabad) screen for.
- Base all comments strictly on the CV and profile provided. Never promise hiring.`;

  const userPrompt = JSON.stringify({
    targetRole: role,
    profile: {
      experienceYears: user.experienceYears ?? 0,
      education: user.education,
      preferredCities: user.preferredCities,
    },
    deterministicChecks: {
      matchedCoreSkills: skillsCat.matchedCore,
      missingCoreSkills: skillsCat.missingCore,
      hasGithub: presCode.hasGithub,
      hasLinkedin: presCode.hasLinkedin,
      hasPortfolio: presCode.hasPortfolio,
    },
    parsedCV: {
      summary: parsed.summary,
      skills: parsed.skills,
      education: parsed.education,
      experience: parsed.experience,
      projects: parsed.projects,
      certifications: parsed.certifications,
      links: parsed.links,
    },
    rawTextExcerpt: rawText.slice(0, 8000),
  });

  const { data: ai, modelUsed } = await generateStructuredJson({
    systemPrompt,
    userPrompt,
    schema: aiScoreSchema,
    temperature: 0.2,
  });

  const projectsCat = {
    category: 'Projects',
    score: clamp(Math.round(ai.projectsScore), 0, 20),
    max: 20,
    notes: ai.projectsNotes,
  };

  const experienceCat = {
    category: 'Experience / internships',
    score: clamp(Math.round(expCode.codeScore + ai.experienceAiScore), 0, 15),
    max: 15,
    notes: ai.experienceNotes,
  };

  const atsCat = {
    category: 'Resume quality & ATS format',
    score: clamp(Math.round(ai.atsScore), 0, 15),
    max: 15,
    notes: ai.atsNotes,
  };

  const presentationCat = {
    category: 'Presentation & links',
    score: clamp(Math.round(presCode.codeScore + ai.presentationAiScore), 0, 10),
    max: 10,
    notes: ai.presentationNotes,
  };

  const breakdown = [
    educationCat,
    skillsCat,
    projectsCat,
    experienceCat,
    atsCat,
    presentationCat,
  ].map(({ category, score, max, notes }) => ({ category, score, max, notes }));

  const total = breakdown.reduce((sum, item) => sum + item.score, 0);
  const overall = clamp(Math.round(total), 1, 100);

  return {
    targetRole: role,
    overall,
    breakdown,
    strengths: ai.strengths,
    gaps: ai.gaps,
    fixes: ai.fixes,
    modelUsed,
  };
}
