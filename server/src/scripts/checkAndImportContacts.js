import { Resolver } from 'node:dns/promises';
import fsPromises from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Contact } from '../models/Contact.js';
import { parseCsv } from '../utils/csv.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '../../..');
const DEFAULT_INPUT_PATHS = [
  path.join(PROJECT_ROOT, 'cvpulse_contacts.csv'),
  'C:\\Users\\haris\\Downloads\\cvpulse_contacts.csv',
];
const OUTPUT_CSV_PATH = path.join(PROJECT_ROOT, 'contacts_checked.csv');

const emailSchema = z.string().trim().email();

function createMxResolver() {
  const resolver = new Resolver({ timeout: 4000, tries: 2 });
  resolver.setServers(['8.8.8.8', '1.1.1.1']);
  return resolver;
}

export async function hasMxRecord(domain, resolver = createMxResolver()) {
  if (!domain) return false;
  try {
    const records = await resolver.resolveMx(domain);
    return Array.isArray(records) && records.some((r) => r.exchange && r.exchange !== '.');
  } catch {
    return false;
  }
}

export async function defaultFetchPage(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });
    if (!res.ok) return '';
    return await res.text();
  } catch {
    return '';
  } finally {
    clearTimeout(timer);
  }
}

export async function classifyContactRow(
  row,
  { resolver = createMxResolver(), fetchPage = defaultFetchPage } = {}
) {
  const email = String(row.hrEmail || '').trim().toLowerCase();
  if (!emailSchema.safeParse(email).success) {
    return 'dead domain';
  }

  const domain = email.split('@')[1]?.toLowerCase();
  const mxOk = await hasMxRecord(domain, resolver);
  if (!mxOk) {
    return 'dead domain';
  }

  const urls = [...new Set([row.careersUrl, row.website, row.sourceUrl])]
    .map((u) => String(u || '').trim())
    .filter((u) => /^https?:\/\//i.test(u));

  for (const url of urls) {
    const html = await fetchPage(url);
    if (!html) continue;
    const normalized = html.toLowerCase().replace(/&#64;|&#x40;|%40/g, '@');
    if (normalized.includes(email)) {
      return 'found';
    }
  }

  return 'not found';
}

export function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function serializeCsv(headers, rows) {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((r) => headers.map((h) => escapeCsvCell(r[h] ?? '')).join(','));
  return [headerLine, ...dataLines].join('\r\n');
}

async function resolveInputCsvPath() {
  for (const candidate of DEFAULT_INPUT_PATHS) {
    try {
      await fsPromises.access(candidate);
      return candidate;
    } catch {
      // try next
    }
  }
  throw new Error(
    `Could not find cvpulse_contacts.csv in ${DEFAULT_INPUT_PATHS.join(' or ')}`
  );
}

async function mapWithConcurrency(items, concurrency, fn) {
  const results = new Array(items.length);
  let cursor = 0;

  async function worker() {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      results[idx] = await fn(items[idx], idx);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () =>
    worker()
  );
  await Promise.all(workers);
  return results;
}

async function run() {
  const inputPath = await resolveInputCsvPath();
  const csvText = await fsPromises.readFile(inputPath, 'utf8');
  const parsedRows = parseCsv(csvText);
  if (parsedRows.length < 2) {
    throw new Error('Input CSV has no data rows.');
  }

  const originalHeaders = parsedRows[0].map((h) => h.trim());
  const indexOf = Object.fromEntries(originalHeaders.map((h, i) => [h, i]));

  const rowObjects = parsedRows.slice(1).map((cells) => {
    const obj = {};
    for (const h of originalHeaders) {
      obj[h] = (cells[indexOf[h]] || '').trim();
    }
    return obj;
  });

  const resolver = createMxResolver();
  const checkedRows = await mapWithConcurrency(rowObjects, 8, async (row) => {
    const checkResult = await classifyContactRow(row, { resolver });
    return { ...row, checkResult };
  });

  const outputHeaders = originalHeaders.includes('checkResult')
    ? originalHeaders
    : [...originalHeaders, 'checkResult'];
  await fsPromises.writeFile(
    OUTPUT_CSV_PATH,
    serializeCsv(outputHeaders, checkedRows),
    'utf8'
  );

  const counts = {
    found: checkedRows.filter((r) => r.checkResult === 'found').length,
    'not found': checkedRows.filter((r) => r.checkResult === 'not found').length,
    'dead domain': checkedRows.filter((r) => r.checkResult === 'dead domain').length,
  };

  await connectDB(env.MONGO_URI);

  let imported = 0;
  let skippedDead = 0;
  let skippedDuplicate = 0;
  let skippedInvalid = 0;

  const seenEmails = new Set();
  for (const row of checkedRows) {
    if (row.checkResult === 'dead domain') {
      skippedDead += 1;
      continue;
    }

    const hrEmail = row.hrEmail.trim().toLowerCase();
    if (!hrEmail || seenEmails.has(hrEmail)) {
      skippedDuplicate += 1;
      continue;
    }
    seenEmails.add(hrEmail);

    const existing = await Contact.findOne({ hrEmail });
    if (existing) {
      skippedDuplicate += 1;
      continue;
    }

    const sourceUrl = /^https?:\/\//i.test(row.sourceUrl)
      ? row.sourceUrl
      : /^https?:\/\//i.test(row.careersUrl)
        ? row.careersUrl
        : /^https?:\/\//i.test(row.website)
          ? row.website
          : '';

    if (!row.companyName || !row.city || !sourceUrl) {
      skippedInvalid += 1;
      continue;
    }

    const roleTags = String(row.roleTags || '')
      .split(/[;|,]/)
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 15);

    await Contact.create({
      companyName: row.companyName,
      city: row.city,
      hrEmail,
      website: /^https?:\/\//i.test(row.website) ? row.website : '',
      careersUrl: /^https?:\/\//i.test(row.careersUrl) ? row.careersUrl : '',
      sourceUrl,
      roleTags,
      notes: row.notes || '',
      status: 'pending',
      checkResult: row.checkResult,
    });
    imported += 1;
  }

  await mongoose.disconnect();

  console.log(
    JSON.stringify(
      {
        inputPath,
        outputPath: OUTPUT_CSV_PATH,
        totalRows: checkedRows.length,
        counts,
        importedPending: imported,
        skippedDead,
        skippedDuplicate,
        skippedInvalid,
      },
      null,
      2
    )
  );
}

const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  run().catch((err) => {
    console.error('Check/import failed:', err.message);
    process.exit(1);
  });
}
