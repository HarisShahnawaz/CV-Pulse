import { z } from 'zod';
import { generateStructuredJson } from './ai.js';

const jobExtractionSchema = z.object({
  companyName: z.string().catch(''),
  city: z.string().catch(''),
  role: z.string().catch(''),
  hrEmail: z.string().catch(''),
  website: z.string().catch(''),
  requirements: z.array(z.string()).catch([]),
  summary: z.string().catch(''),
});

export async function extractJobPost(jobText) {
  const truncated = String(jobText || '').slice(0, 12000);

  const systemPrompt = `You extract structured job details from a pasted job post.
Return ONLY valid JSON with these exact keys:
{
  "companyName": "string",
  "city": "string (e.g. Lahore, Karachi, Islamabad, Remote, or empty string)",
  "role": "string (job title/role)",
  "hrEmail": "string (ONLY an email address that explicitly appears in the job post, or empty string)",
  "website": "string (URL if explicitly present, or empty string)",
  "requirements": ["string (key technical skills or qualifications mentioned)"],
  "summary": "string (1-2 sentence factual summary)"
}
CRITICAL RULES:
- NEVER invent, guess, or infer an email address (never guess hr@company.com). If no email is written in the text, return "".
- Only include facts present in the text.`;

  const { data } = await generateStructuredJson({
    systemPrompt,
    userPrompt: `Extract job details from this post:\n\n${truncated}`,
    schema: jobExtractionSchema,
    temperature: 0.1,
  });

  const emailCandidate = data.hrEmail.trim().toLowerCase();
  const emailValid = z.string().email().safeParse(emailCandidate).success;
  // Double-check the email actually appears in the pasted text so AI cannot hallucinate one
  const emailInText =
    emailValid && truncated.toLowerCase().includes(emailCandidate);

  return {
    ...data,
    hrEmail: emailInText ? emailCandidate : '',
    requirements: [
      ...new Set(data.requirements.map((r) => r.trim()).filter(Boolean)),
    ].slice(0, 12),
  };
}
