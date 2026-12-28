import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import PDFDocument from 'pdfkit';
import { z } from 'zod';
import { AppError } from '../middleware/error.js';
import { generateStructuredJson } from './ai.js';
import {
  computePresentationCodeScore,
  normalizeSkill,
  resolveRoleEntry,
} from './scoring.js';

const fixedCvSchema = z.object({
  summary: z.string().trim().max(1500).catch(''),
  skills: z.array(z.string().trim().min(1)).max(80).catch([]),
  education: z
    .array(
      z.object({
        degree: z.string().trim().catch(''),
        institution: z.string().trim().catch(''),
        year: z.string().trim().catch(''),
        grade: z.string().trim().catch(''),
      })
    )
    .catch([]),
  experience: z
    .array(
      z.object({
        title: z.string().trim().catch(''),
        company: z.string().trim().catch(''),
        duration: z.string().trim().catch(''),
        highlights: z.array(z.string().trim()).catch([]),
      })
    )
    .catch([]),
  projects: z
    .array(
      z.object({
        name: z.string().trim().catch(''),
        tech: z.array(z.string().trim()).catch([]),
        description: z.string().trim().catch(''),
        link: z.string().trim().catch(''),
      })
    )
    .catch([]),
  certifications: z.array(z.string().trim()).catch([]),
  links: z.array(z.string().trim()).catch([]),
});

function extractNumbers(text) {
  const matches = String(text || '').match(/\b\d+(?:\.\d+)?\b/g);
  return matches || [];
}

function buildMissingDetailsText(missingDetails = {}) {
  const parts = [];
  if (missingDetails.projectDetails) parts.push(missingDetails.projectDetails);
  if (missingDetails.internships) parts.push(missingDetails.internships);
  if (missingDetails.github) parts.push(missingDetails.github);
  if (missingDetails.linkedin) parts.push(missingDetails.linkedin);
  if (missingDetails.portfolio) parts.push(missingDetails.portfolio);
  return parts.join('\n');
}

export function buildFixContext({ user, resume, report, targetRole }) {
  const role =
    targetRole ||
    report?.targetRole ||
    user?.targetRole?.trim() ||
    'Software Engineer (Fresher)';
  const parsed = resume?.parsed || {};
  const rawText = resume?.rawText || '';
  const roleEntry = resolveRoleEntry(role);

  const existingSkills = new Set(
    [...(parsed.skills || []), ...(user?.skills || [])]
      .map(normalizeSkill)
      .filter(Boolean)
  );
  const lowerRaw = rawText.toLowerCase();
  const hasSkill = (skill) => {
    const norm = normalizeSkill(skill);
    if (existingSkills.has(norm)) return true;
    const escaped = norm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(
      lowerRaw
    );
  };

  const suggestedSkills = [...roleEntry.core, ...roleEntry.supporting]
    .filter((s) => !hasSkill(s))
    .slice(0, 10);

  const pres = computePresentationCodeScore(
    parsed.links,
    parsed.projects,
    rawText
  );
  const projects = parsed.projects || [];
  const experience = parsed.experience || [];

  const needsProjectDetails =
    projects.length === 0 ||
    projects.some(
      (p) => !p.description || !/\d|%/.test(String(p.description || ''))
    );
  const needsInternships =
    experience.length === 0 && Number(user?.experienceYears || 0) === 0;

  return {
    targetRole: role,
    parsed,
    gaps: report?.gaps || [],
    fixes: report?.fixes || [],
    suggestedSkills,
    missingFields: {
      needsProjectDetails,
      needsInternships,
      needsGithub: !pres.hasGithub,
      needsLinkedin: !pres.hasLinkedin,
      needsPortfolio: !pres.hasPortfolio,
    },
  };
}

export function validateRewrittenFacts({
  rewritten,
  sourceText,
  allowedSkills,
  allowedCompanies,
  allowedNumbers,
}) {
  const lowerSource = String(sourceText || '').toLowerCase();

  for (const skill of rewritten.skills || []) {
    const norm = normalizeSkill(skill);
    if (!norm) continue;
    if (!allowedSkills.has(norm) && !lowerSource.includes(skill.toLowerCase())) {
      return {
        valid: false,
        reason: `Invented or unconfirmed skill detected: "${skill}"`,
      };
    }
  }

  for (const exp of rewritten.experience || []) {
    const company = String(exp.company || '').trim().toLowerCase();
    if (!company) continue;
    if (!allowedCompanies.has(company) && !lowerSource.includes(company)) {
      return {
        valid: false,
        reason: `Invented company detected: "${exp.company}"`,
      };
    }
  }

  const rewrittenTextToCheck = [
    rewritten.summary || '',
    ...(rewritten.experience || []).flatMap((e) => [
      e.duration || '',
      ...(e.highlights || []),
    ]),
    ...(rewritten.projects || []).map((p) => p.description || ''),
    ...(rewritten.education || []).flatMap((ed) => [
      ed.year || '',
      ed.grade || '',
    ]),
  ].join(' ');

  for (const num of extractNumbers(rewrittenTextToCheck)) {
    if (!allowedNumbers.has(num)) {
      return {
        valid: false,
        reason: `Invented number or metric detected: "${num}"`,
      };
    }
  }

  return { valid: true };
}

export async function rewriteCvWithAI({
  user,
  resume,
  report,
  targetRole,
  missingDetails = {},
  confirmedSkills = [],
}) {
  const role =
    targetRole ||
    report?.targetRole ||
    user?.targetRole?.trim() ||
    'Software Engineer (Fresher)';
  const before = resume.parsed || {};
  const rawText = resume.rawText || '';

  const confirmedClean = [
    ...new Set((confirmedSkills || []).map((s) => String(s).trim()).filter(Boolean)),
  ];

  const mergedSkills = [
    ...new Set([
      ...(before.skills || []),
      ...(user?.skills || []),
      ...confirmedClean,
    ]),
  ];

  const extraLinks = [
    missingDetails.github,
    missingDetails.linkedin,
    missingDetails.portfolio,
  ]
    .map((l) => String(l || '').trim())
    .filter(Boolean);

  const mergedLinks = [...new Set([...(before.links || []), ...extraLinks])];

  const sourceText = [
    rawText,
    JSON.stringify(before),
    JSON.stringify(user?.education || {}),
    String(user?.experienceYears ?? ''),
    buildMissingDetailsText(missingDetails),
    confirmedClean.join(' '),
  ].join('\n');

  const allowedSkills = new Set(
    mergedSkills.map(normalizeSkill).filter(Boolean)
  );
  const allowedCompanies = new Set(
    (before.experience || [])
      .map((e) => String(e.company || '').trim().toLowerCase())
      .filter(Boolean)
  );
  const allowedNumbers = new Set(extractNumbers(sourceText));

  const systemPrompt = `You are a careful ATS CV editor for Pakistani software houses and tech employers.
Rewrite the candidate's CV summary and bullet points using strong action verbs tailored to "${role}".
Return ONLY valid JSON with these exact keys:
{
  "summary": "string",
  "skills": ["string"],
  "education": [{ "degree": "string", "institution": "string", "year": "string", "grade": "string" }],
  "experience": [{ "title": "string", "company": "string", "duration": "string", "highlights": ["string"] }],
  "projects": [{ "name": "string", "tech": ["string"], "description": "string", "link": "string" }],
  "certifications": ["string"],
  "links": ["string"]
}
CRITICAL FACTUALITY RULES:
1. NEVER invent skills, companies, job titles, projects, degrees, grades, dates, links, or numbers/metrics.
2. You may ONLY use skills from the provided "allowedSkills" list (which already includes user-confirmed skills).
3. You may ONLY use numbers that appear in the original CV, profile, or user-provided missing details.
4. Improve wording with clear action verbs and ATS-friendly phrasing using ONLY truthful facts provided.`;

  const userPrompt = JSON.stringify({
    targetRole: role,
    candidateName: user.name,
    education: user.education,
    allowedSkills: mergedSkills,
    links: mergedLinks,
    originalParsedCV: before,
    userProvidedMissingDetails: missingDetails,
    scoreReportGaps: report?.gaps || [],
    scoreReportFixes: report?.fixes || [],
  });

  const { data: rewritten } = await generateStructuredJson({
    systemPrompt,
    userPrompt,
    schema: fixedCvSchema,
    temperature: 0.2,
  });

  const check = validateRewrittenFacts({
    rewritten,
    sourceText,
    allowedSkills,
    allowedCompanies,
    allowedNumbers,
  });

  if (!check.valid) {
    throw new AppError(
      503,
      `AI rewrite rejected (${check.reason}). Please try again.`,
      'AI_FACT_VIOLATION'
    );
  }

  return {
    before: {
      summary: before.summary || '',
      skills: before.skills || [],
      education: before.education || [],
      experience: before.experience || [],
      projects: before.projects || [],
      certifications: before.certifications || [],
      links: before.links || [],
    },
    after: {
      summary: rewritten.summary || before.summary || '',
      skills: rewritten.skills.length > 0 ? rewritten.skills : mergedSkills,
      education:
        rewritten.education.length > 0
          ? rewritten.education
          : before.education || [],
      experience: rewritten.experience,
      projects: rewritten.projects,
      certifications: rewritten.certifications,
      links: [
        ...new Set([...(rewritten.links || []), ...mergedLinks]),
      ].filter(Boolean),
    },
  };
}

export function buildPlainTextCv({ user, cv }) {
  const lines = [];
  lines.push(user?.name || 'Candidate');
  if (user?.email) lines.push(user.email);
  if (user?.targetRole) lines.push(`Target Role: ${user.targetRole}`);
  if (cv.links?.length) lines.push(cv.links.join(' | '));
  lines.push('');

  if (cv.summary) {
    lines.push('SUMMARY');
    lines.push(cv.summary);
    lines.push('');
  }

  if (cv.skills?.length) {
    lines.push('SKILLS');
    lines.push(cv.skills.join(', '));
    lines.push('');
  }

  if (cv.experience?.length) {
    lines.push('EXPERIENCE');
    for (const exp of cv.experience) {
      lines.push(
        [exp.title, exp.company, exp.duration].filter(Boolean).join(' — ')
      );
      for (const h of exp.highlights || []) {
        lines.push(`- ${h}`);
      }
    }
    lines.push('');
  }

  if (cv.projects?.length) {
    lines.push('PROJECTS');
    for (const proj of cv.projects) {
      const header = [proj.name, proj.tech?.join(', '), proj.link]
        .filter(Boolean)
        .join(' | ');
      lines.push(header);
      if (proj.description) lines.push(`- ${proj.description}`);
    }
    lines.push('');
  }

  if (cv.education?.length) {
    lines.push('EDUCATION');
    for (const ed of cv.education) {
      lines.push(
        [ed.degree, ed.institution, ed.year, ed.grade]
          .filter(Boolean)
          .join(' | ')
      );
    }
    lines.push('');
  }

  if (cv.certifications?.length) {
    lines.push('CERTIFICATIONS');
    for (const cert of cv.certifications) {
      lines.push(`- ${cert}`);
    }
  }

  return lines.join('\n').trim();
}

export async function generateAtsPdfBuffer({ user, cv }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 48,
      info: {
        Title: `${user?.name || 'Candidate'} - CV`,
        Author: user?.name || 'CV-Pulse',
      },
    });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const addSection = (title) => {
      doc.moveDown(0.5);
      doc
        .font('Helvetica-Bold')
        .fontSize(11)
        .fillColor('#111111')
        .text(title.toUpperCase());
      doc
        .moveTo(doc.page.margins.left, doc.y + 2)
        .lineTo(doc.page.width - doc.page.margins.right, doc.y + 2)
        .lineWidth(0.75)
        .strokeColor('#CCCCCC')
        .stroke();
      doc.moveDown(0.4);
    };

    doc
      .font('Helvetica-Bold')
      .fontSize(18)
      .fillColor('#111111')
      .text(user?.name || 'Candidate');
    const contactLine = [user?.email, ...(cv.links || [])]
      .filter(Boolean)
      .join('  |  ');
    if (contactLine) {
      doc
        .font('Helvetica')
        .fontSize(9.5)
        .fillColor('#444444')
        .text(contactLine);
    }

    if (cv.summary) {
      addSection('Summary');
      doc
        .font('Helvetica')
        .fontSize(10)
        .fillColor('#222222')
        .text(cv.summary, { lineGap: 2 });
    }

    if (cv.skills?.length) {
      addSection('Skills');
      doc
        .font('Helvetica')
        .fontSize(10)
        .fillColor('#222222')
        .text(cv.skills.join(' • '), { lineGap: 2 });
    }

    if (cv.experience?.length) {
      addSection('Experience');
      for (const exp of cv.experience) {
        doc
          .font('Helvetica-Bold')
          .fontSize(10.5)
          .fillColor('#111111')
          .text([exp.title, exp.company].filter(Boolean).join(' — '));
        if (exp.duration) {
          doc
            .font('Helvetica')
            .fontSize(9)
            .fillColor('#555555')
            .text(exp.duration);
        }
        for (const h of exp.highlights || []) {
          doc
            .font('Helvetica')
            .fontSize(9.8)
            .fillColor('#222222')
            .text(`• ${h}`, { indent: 10, lineGap: 1.5 });
        }
        doc.moveDown(0.3);
      }
    }

    if (cv.projects?.length) {
      addSection('Projects');
      for (const proj of cv.projects) {
        const title = [proj.name, proj.tech?.join(', ')]
          .filter(Boolean)
          .join(' — ');
        doc
          .font('Helvetica-Bold')
          .fontSize(10.5)
          .fillColor('#111111')
          .text(title || 'Project');
        if (proj.link) {
          doc
            .font('Helvetica')
            .fontSize(9)
            .fillColor('#444444')
            .text(proj.link);
        }
        if (proj.description) {
          doc
            .font('Helvetica')
            .fontSize(9.8)
            .fillColor('#222222')
            .text(`• ${proj.description}`, { indent: 10, lineGap: 1.5 });
        }
        doc.moveDown(0.3);
      }
    }

    if (cv.education?.length) {
      addSection('Education');
      for (const ed of cv.education) {
        doc
          .font('Helvetica-Bold')
          .fontSize(10)
          .fillColor('#111111')
          .text(
            [ed.degree, ed.institution].filter(Boolean).join(' — ') ||
              'Education'
          );
        const meta = [ed.year, ed.grade].filter(Boolean).join(' | ');
        if (meta) {
          doc
            .font('Helvetica')
            .fontSize(9.5)
            .fillColor('#444444')
            .text(meta);
        }
      }
    }

    if (cv.certifications?.length) {
      addSection('Certifications');
      for (const cert of cv.certifications) {
        doc
          .font('Helvetica')
          .fontSize(9.8)
          .fillColor('#222222')
          .text(`• ${cert}`, { indent: 10 });
      }
    }

    doc.end();
  });
}

export async function generateAtsDocxBuffer({ user, cv }) {
  const children = [
    new Paragraph({
      text: user?.name || 'Candidate',
      heading: HeadingLevel.TITLE,
    }),
  ];

  const contactLine = [user?.email, ...(cv.links || [])]
    .filter(Boolean)
    .join(' | ');
  if (contactLine) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: contactLine, size: 20 })],
      })
    );
  }

  const pushHeading = (title) => {
    children.push(
      new Paragraph({
        text: title,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 220, after: 80 },
      })
    );
  };

  if (cv.summary) {
    pushHeading('Summary');
    children.push(new Paragraph({ text: cv.summary }));
  }

  if (cv.skills?.length) {
    pushHeading('Skills');
    children.push(new Paragraph({ text: cv.skills.join(', ') }));
  }

  if (cv.experience?.length) {
    pushHeading('Experience');
    for (const exp of cv.experience) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: [exp.title, exp.company, exp.duration]
                .filter(Boolean)
                .join(' — '),
              bold: true,
            }),
          ],
          spacing: { before: 100 },
        })
      );
      for (const h of exp.highlights || []) {
        children.push(
          new Paragraph({
            text: h,
            bullet: { level: 0 },
          })
        );
      }
    }
  }

  if (cv.projects?.length) {
    pushHeading('Projects');
    for (const proj of cv.projects) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: [proj.name, proj.tech?.join(', '), proj.link]
                .filter(Boolean)
                .join(' | '),
              bold: true,
            }),
          ],
          spacing: { before: 100 },
        })
      );
      if (proj.description) {
        children.push(
          new Paragraph({
            text: proj.description,
            bullet: { level: 0 },
          })
        );
      }
    }
  }

  if (cv.education?.length) {
    pushHeading('Education');
    for (const ed of cv.education) {
      children.push(
        new Paragraph({
          text: [ed.degree, ed.institution, ed.year, ed.grade]
            .filter(Boolean)
            .join(' | '),
        })
      );
    }
  }

  if (cv.certifications?.length) {
    pushHeading('Certifications');
    for (const cert of cv.certifications) {
      children.push(
        new Paragraph({
          text: cert,
          bullet: { level: 0 },
        })
      );
    }
  }

  const doc = new Document({
    sections: [{ children }],
  });

  return Packer.toBuffer(doc);
}
