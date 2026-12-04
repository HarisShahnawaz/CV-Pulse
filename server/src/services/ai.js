import { env } from '../config/env.js';
import { AppError } from '../middleware/error.js';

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
    throw new AppError(502, 'AI returned invalid JSON output', 'AI_INVALID_JSON');
  }

  const validated = schema.safeParse(parsedJson);
  if (!validated.success) {
    throw new AppError(
      502,
      'AI output did not match expected schema',
      'AI_SCHEMA_MISMATCH'
    );
  }
  return validated.data;
}

async function callGemini({ systemPrompt, userPrompt, temperature }) {
  if (!env.GEMINI_API_KEY) {
    throw new AppError(
      503,
      'GEMINI_API_KEY is not configured on the server',
      'AI_NOT_CONFIGURED'
    );
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.GEMINI_MODEL
  )}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

  const response = await fetch(endpoint, {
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
  });

  if (!response.ok) {
    throw new AppError(
      502,
      `Gemini API request failed (${response.status})`,
      'AI_UPSTREAM_ERROR'
    );
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new AppError(502, 'Gemini returned an empty response', 'AI_EMPTY_RESPONSE');
  }
  return { text, modelUsed: env.GEMINI_MODEL };
}

async function callGroq({ systemPrompt, userPrompt, temperature }) {
  if (!env.GROQ_API_KEY) {
    throw new AppError(
      503,
      'GROQ_API_KEY is not configured on the server',
      'AI_NOT_CONFIGURED'
    );
  }

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: env.GROQ_MODEL,
      temperature,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    throw new AppError(
      502,
      `Groq API request failed (${response.status})`,
      'AI_UPSTREAM_ERROR'
    );
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) {
    throw new AppError(502, 'Groq returned an empty response', 'AI_EMPTY_RESPONSE');
  }
  return { text, modelUsed: env.GROQ_MODEL };
}

export async function generateStructuredJson({
  systemPrompt,
  userPrompt,
  schema,
  temperature = 0.2,
}) {
  const provider = env.AI_PROVIDER;
  const result =
    provider === 'groq'
      ? await callGroq({ systemPrompt, userPrompt, temperature })
      : await callGemini({ systemPrompt, userPrompt, temperature });

  const data = parseJsonResponse(result.text, schema);
  return { data, modelUsed: result.modelUsed, provider };
}
