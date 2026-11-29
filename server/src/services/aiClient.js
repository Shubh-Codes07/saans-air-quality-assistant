import { env } from '../config/env.js';
import { AI_REQUEST_TIMEOUT_MS } from '../config/constants.js';

/**
 * Strips optional markdown code fences and parses raw text into JSON.
 *
 * @param {string} rawText
 * @returns {unknown}
 */
function parseJsonResponse(rawText) {
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

/**
 * Performs a single Gemini generateContent call expecting JSON output.
 *
 * @param {string} prompt
 * @param {{ model?: string, apiKey?: string, temperature?: number, timeoutMs?: number }} options
 * @returns {Promise<string>}
 */
async function fetchGeminiText(prompt, { model, apiKey, temperature, timeoutMs }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Gemini API returned status ${response.status}`);
    }

    const json = await response.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('Empty response from Gemini');
    }

    return rawText;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Calls Google Gemini requesting structured JSON, validates against a Zod schema,
 * retries once with the validation/parse error feedback, and invokes the caller's
 * fallback if Gemini is unconfigured, errors, or fails validation twice.
 *
 * @template T
 * @param {Object} params
 * @param {string} params.prompt - Prompt instructing Gemini to return JSON
 * @param {import('zod').ZodType<T>} params.schema - Zod schema to validate output
 * @param {(() => T | Promise<T>) | T} params.fallback - Fallback function or value
 * @param {number} [params.temperature=0.3] - Sampling temperature
 * @param {number} [params.timeoutMs=15000] - Request timeout in milliseconds
 * @returns {Promise<{ data: T, source: 'gemini' | 'fallback' }>}
 */
export async function generateStructuredJson({
  prompt,
  schema,
  fallback,
  temperature = 0.3,
  timeoutMs = AI_REQUEST_TIMEOUT_MS,
}) {
  const resolveFallback = async () => {
    const data =
      typeof fallback === 'function'
        ? await /** @type {() => T | Promise<T>} */ (fallback)()
        : fallback;
    return { data, source: /** @type {'fallback'} */ ('fallback') };
  };

  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'placeholder-gemini-key') {
    return resolveFallback();
  }

  const model = env.GEMINI_MODEL || 'gemini-2.5-flash';
  let lastError = null;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const currentPrompt =
      attempt === 0
        ? prompt
        : `${prompt}\n\nIMPORTANT: Your previous output failed with: ${lastError}. Fix this and return ONLY valid JSON matching the exact schema.`;

    try {
      const rawText = await fetchGeminiText(currentPrompt, {
        model,
        apiKey,
        temperature,
        timeoutMs,
      });
      const parsedJson = parseJsonResponse(rawText);
      const validation = schema.safeParse(parsedJson);

      if (validation.success) {
        return { data: validation.data, source: /** @type {'gemini'} */ ('gemini') };
      }

      lastError = validation.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    } catch (err) {
      lastError = err.message || 'Unknown Gemini error';
    }
  }

  console.warn('[AI CLIENT]: Falling back after Gemini failure:', lastError);
  return resolveFallback();
}

