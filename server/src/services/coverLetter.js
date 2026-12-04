import { z } from 'zod';
import { generateStructuredJson } from './ai.js';

const coverLetterSchema = z.object({
  subject: z.string().trim().min(5).max(200),
  coverLetter: z.string().trim().min(80).max(4000),
});

const TONE_INSTRUCTIONS = {
  professional: 'Tone: crisp, polite, and professional.',
  concise: 'Tone: direct, crisp, and concise (aim near 150 words).',
  enthusiastic:
    'Tone: warm, motivated, and genuinely interested in the engineering team without hype or flattery.',
};

export async function generateCoverLetter({
  user,
  resume,
  contact,
  role,
  tone = 'professional',
}) {
  const cleanRole = String(role || user.targetRole || 'Software Engineer').trim();
  const expectedSubject = `Application for ${cleanRole} - ${user.name}`;
  const parsed = resume.parsed || {};

  const systemPrompt = `You write short, truthful job application emails for job seekers applying to software houses.
Return ONLY valid JSON:
{
  "subject": "string",
  "coverLetter": "string"
}
STRICT RULES:
1. Subject MUST be exactly: "${expectedSubject}"
2. Length: about 150 to 220 words.
3. HARD FACTUALITY RULE: ONLY use facts, skills, projects, degrees, numbers, and employers that explicitly appear in the candidate's CV or profile below. NEVER invent experience, skills, companies, metrics, or degrees. If something is missing from the CV, leave it out.
4. No fake flattery (never say "esteemed organization" or "I am a perfect fit").
5. Mention 2 to 3 relevant projects or skills with concrete specifics from the CV.
6. ${TONE_INSTRUCTIONS[tone] || TONE_INSTRUCTIONS.professional}
7. End cleanly with "Best regards," and "${user.name}".`;

  const userPrompt = JSON.stringify({
    candidateName: user.name,
    targetRole: cleanRole,
    companyName: contact.companyName,
    companyCity: contact.city,
    companyContext: contact.notes || '',
    profile: {
      education: user.education,
      experienceYears: user.experienceYears,
      skills: user.skills,
    },
    parsedCV: {
      summary: parsed.summary,
      skills: parsed.skills,
      education: parsed.education,
      experience: parsed.experience,
      projects: parsed.projects,
      certifications: parsed.certifications,
    },
  });

  const { data } = await generateStructuredJson({
    systemPrompt,
    userPrompt,
    schema: coverLetterSchema,
    temperature: 0.3,
  });

  return {
    subject: expectedSubject,
    coverLetter: data.coverLetter,
  };
}
