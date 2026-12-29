import fsPromises from 'node:fs/promises';
import mammoth from 'mammoth';
import { PDFParse } from 'pdf-parse';
import { z } from 'zod';
import { AppError } from '../middleware/error.js';
import { generateStructuredJson } from './ai.js';

const MAX_AI_INPUT_CHARS = 18000;

const parsedResumeSchema = z.object({
  summary: z.string().catch(''),
  skills: z.array(z.string()).catch([]),
  education: z
    .array(
      z.object({
        degree: z.string().catch(''),
        institution: z.string().catch(''),
        year: z.string().catch(''),
        grade: z.string().catch(''),
      })
    )
    .catch([]),
  experience: z
    .array(
      z.object({
        title: z.string().catch(''),
        company: z.string().catch(''),
        duration: z.string().catch(''),
        highlights: z.array(z.string()).catch([]),
      })
    )
    .catch([]),
  projects: z
    .array(
      z.object({
        name: z.string().catch(''),
        tech: z.array(z.string()).catch([]),
        description: z.string().catch(''),
        link: z.string().catch(''),
      })
    )
    .catch([]),
  certifications: z.array(z.string()).catch([]),
  links: z.array(z.string()).catch([]),
});

export async function extractTextFromBuffer(buffer, mimeType) {
  let text = '';

  try {
    if (mimeType === 'application/pdf') {
      const parser = new PDFParse({ data: buffer });
      try {
        const result = await parser.getText();
        text = result?.text || '';
      } finally {
        await parser.destroy();
      }
    } else {
      const result = await mammoth.extractRawText({ buffer });
      text = result?.value || '';
    }
  } catch {
    throw new AppError(
      400,
      'Failed to read text from the uploaded file. Ensure it is a valid, uncorrupted PDF or DOCX.',
      'FILE_PARSE_ERROR'
    );
  }

  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (normalized.length < 30) {
    throw new AppError(
      400,
      'No readable text was found in this file. Please upload a text-based PDF or DOCX (not a scanned image).',
      'EMPTY_RESUME_TEXT'
    );
  }

  return normalized;
}

export async function extractTextFromFile(filePath, mimeType) {
  const buffer = await fsPromises.readFile(filePath);
  return extractTextFromBuffer(buffer, mimeType);
}

export async function parseResumeWithAI(rawText) {
  const truncatedText = rawText.slice(0, MAX_AI_INPUT_CHARS);

  const systemPrompt = `You are a precise CV/resume parser.
Extract structured facts from the resume text and return ONLY valid JSON with these exact top-level keys:
{
  "summary": "string (1-3 sentence factual summary based only on the CV, or empty string)",
  "skills": ["string"],
  "education": [{ "degree": "string", "institution": "string", "year": "string", "grade": "string" }],
  "experience": [{ "title": "string", "company": "string", "duration": "string", "highlights": ["string"] }],
  "projects": [{ "name": "string", "tech": ["string"], "description": "string", "link": "string" }],
  "certifications": ["string"],
  "links": ["string"]
}
Rules:
- Only include facts explicitly written in the resume text.
- Never invent skills, degrees, companies, grades, projects, or URLs.
- Deduplicate skills and clean whitespace.
- If a section is missing, return an empty array [] or empty string "".`;

  const userPrompt = `Parse the following CV text into the required JSON structure:\n\n${truncatedText}`;

  const { data } = await generateStructuredJson({
    systemPrompt,
    userPrompt,
    schema: parsedResumeSchema,
    temperature: 0.1,
  });

  return {
    ...data,
    skills: [...new Set(data.skills.map((s) => s.trim()).filter(Boolean))],
    certifications: [
      ...new Set(data.certifications.map((c) => c.trim()).filter(Boolean)),
    ],
    links: [...new Set(data.links.map((l) => l.trim()).filter(Boolean))],
  };
}
