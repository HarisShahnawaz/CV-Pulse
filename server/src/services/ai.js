import 'dotenv/config';
import { AppError } from '../middleware/error.js';

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_GROQ_MODEL = 'llama-3.3-70b-versatile';
const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);
const RETRY_DELAYS_MS = [1000, 2000, 4000];
const AI_BUSY_MESSAGE = 'AI is busy right now, please try again in a minute';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function withJitter(baseMs) {
  return baseMs + Math.floor(Math.random() * 250);
}

function stripCodeFences(text) {
  const trimmed = text.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

function parseJsonResponse(rawContent, schema) {
  let parsedJson;
  try {
    parsedJson = JSON.parse(stripCodeFences(rawContent));
  } catch {
    throw new AppError(503, AI_BUSY_MESSAGE, 'AI_INVALID_JSON');
  }

  const validated = schema.safeParse(parsedJson);
  if (!validated.success) {
    throw new AppError(503, AI_BUSY_MESSAGE, 'AI_SCHEMA_MISMATCH');
  }
  return validated.data;
}

function ensureJsonKeyword(systemPrompt, userPrompt) {
  if (/\bjson\b/i.test(systemPrompt) || /\bjson\b/i.test(userPrompt)) {
    return systemPrompt;
  }
  return `${systemPrompt}\nRespond in JSON.`;
}

async function fetchWithRetry({ provider, model, url, options }) {
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt += 1) {
    let response;
    try {
      response = await fetch(url, options);
    } catch (networkErr) {
      console.error('[ai network error]', {
        provider,
        model,
        message: networkErr.message,
      });
      if (attempt < RETRY_DELAYS_MS.length) {
        await sleep(withJitter(RETRY_DELAYS_MS[attempt]));
        continue;
      }
      throw new AppError(503, AI_BUSY_MESSAGE, 'AI_BUSY');
    }

    if (response.ok) {
      return response;
    }

    const bodyText = await response.text().catch(() => '');
    console.error('[ai error]', {
      provider,
      status: response.status,
      model,
      body: bodyText.slice(0, 500),
    });

    if (
      RETRYABLE_STATUSES.has(response.status) &&
      attempt < RETRY_DELAYS_MS.length
    ) {
      await sleep(withJitter(RETRY_DELAYS_MS[attempt]));
      continue;
    }

    throw new AppError(503, AI_BUSY_MESSAGE, 'AI_BUSY');
  }

  throw new AppError(503, AI_BUSY_MESSAGE, 'AI_BUSY');
}

async function callGemini({ systemPrompt, userPrompt, temperature }) {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;

  if (!apiKey) {
    throw new AppError(
      503,
      'GEMINI_API_KEY is not configured on the server',
      'AI_NOT_CONFIGURED'
    );
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetchWithRetry({
    provider: 'gemini',
    model,
    url: endpoint,
    options: {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature,
          responseMimeType: 'application/json',
        },
      }),
    },
  });

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new AppError(503, AI_BUSY_MESSAGE, 'AI_EMPTY_RESPONSE');
  }
  return { text, modelUsed: model };
}

async function callGroq({ systemPrompt, userPrompt, temperature }) {
  const apiKey = process.env.GROQ_API_KEY?.trim() || '';
  const model = process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;

  if (!apiKey) {
    throw new AppError(
      503,
      'GROQ_API_KEY is not configured on the server',
      'AI_NOT_CONFIGURED'
    );
  }

  const safeSystemPrompt = ensureJsonKeyword(systemPrompt, userPrompt);

  const response = await fetchWithRetry({
    provider: 'groq',
    model,
    url: GROQ_ENDPOINT,
    options: {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: safeSystemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    },
  });

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) {
    throw new AppError(503, AI_BUSY_MESSAGE, 'AI_EMPTY_RESPONSE');
  }
  return { text, modelUsed: model };
}

export async function generateStructuredJson({
  systemPrompt,
  userPrompt,
  schema,
  temperature = 0.2,
}) {
  const provider =
    (process.env.AI_PROVIDER?.trim() || 'gemini').toLowerCase() === 'groq'
      ? 'groq'
      : 'gemini';

  const result =
    provider === 'groq'
      ? await callGroq({ systemPrompt, userPrompt, temperature })
      : await callGemini({ systemPrompt, userPrompt, temperature });

  const data = parseJsonResponse(result.text, schema);
  return { data, modelUsed: result.modelUsed, provider };
}
