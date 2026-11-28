import { describe, it, expect, vi, beforeEach } from 'vitest';
import { z } from 'zod';
import { generateStructuredJson } from '../services/aiClient.js';
import { env } from '../config/env.js';

const testSchema = z.object({
  advice: z.string().min(1),
  level: z.enum(['low', 'high']),
});

function makeGeminiResponse(text) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [{ content: { parts: [{ text }] } }],
    }),
  };
}

describe('aiClient.generateStructuredJson', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    env.GEMINI_API_KEY = 'test-gemini-key';
    env.GEMINI_MODEL = 'gemini-2.5-flash';
  });

  it('returns parsed data with source="gemini" on valid JSON response', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(makeGeminiResponse(JSON.stringify({ advice: 'Stay indoors', level: 'high' })));

    const result = await generateStructuredJson({
      prompt: 'Give air advice',
      schema: testSchema,
      fallback: () => ({ advice: 'Fallback advice', level: 'low' }),
    });

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data: { advice: 'Stay indoors', level: 'high' },
      source: 'gemini',
    });
  });

  it('retries once when first response is invalid JSON and succeeds on retry', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(makeGeminiResponse('{not valid json'))
      .mockResolvedValueOnce(makeGeminiResponse('```json\n{"advice":"Use N95","level":"high"}\n```'));

    const result = await generateStructuredJson({
      prompt: 'Give air advice',
      schema: testSchema,
      fallback: () => ({ advice: 'Fallback advice', level: 'low' }),
    });

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(result).toEqual({
      data: { advice: 'Use N95', level: 'high' },
      source: 'gemini',
    });
  });

  it('falls back when both Gemini attempts fail validation or API errors', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(makeGeminiResponse(JSON.stringify({ advice: '', level: 'invalid' })))
      .mockResolvedValueOnce({ ok: false, status: 503 });

    const fallbackFn = vi.fn(() => ({ advice: 'Deterministic fallback', level: 'low' }));

    const result = await generateStructuredJson({
      prompt: 'Give air advice',
      schema: testSchema,
      fallback: fallbackFn,
    });

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(fallbackFn).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      data: { advice: 'Deterministic fallback', level: 'low' },
      source: 'fallback',
    });
  });

  it('uses fallback immediately when GEMINI_API_KEY is placeholder', async () => {
    env.GEMINI_API_KEY = 'placeholder-gemini-key';
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const result = await generateStructuredJson({
      prompt: 'Give air advice',
      schema: testSchema,
      fallback: { advice: 'Offline fallback', level: 'low' },
    });

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(result).toEqual({
      data: { advice: 'Offline fallback', level: 'low' },
      source: 'fallback',
    });
  });
});

