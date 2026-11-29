import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';
import { supabaseAdmin } from '../lib/supabase.js';
import { env } from '../config/env.js';
import { clearAirQualityCache } from '../services/airDataService.js';
import { ACTION_CATALOG_BY_KEY } from '../../../shared/actionCatalog.js';
import {
  SAMPLE_HOUSEHOLD_ID as HH_ID,
  SAMPLE_HOUSEHOLD as sampleHousehold,
  mockOpenMeteoFetch,
  mockGeminiJsonResponse as mockGeminiResponse,
  mockHouseholdLookupChain,
} from './helpers/mockData.js';

describe('Plan & Actions APIs', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearAirQualityCache();
    env.GEMINI_API_KEY = 'test-gemini-key';
    vi.spyOn(console, 'info').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(supabaseAdmin.auth, 'getUser').mockResolvedValue({
      data: { user: { id: 'owner-1' } },
      error: null,
    });
  });

  it('generates plan via Gemini, drops unknown keys, and preserves catalog impact numbers', async () => {
    vi.spyOn(supabaseAdmin, 'from').mockImplementation((table) => {
      if (table === 'aq_households') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValue({ data: sampleHousehold, error: null }),
              }),
            }),
          }),
        };
      }
      if (table === 'aq_plans') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                eq: vi.fn().mockReturnValue({
                  maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
                }),
              }),
            }),
          }),
          upsert: vi.fn().mockImplementation((row) => ({
            select: vi.fn().mockReturnValue({
              single: vi.fn().mockResolvedValue({ data: row, error: null }),
            }),
          })),
        };
      }
      return {};
    });

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(mockOpenMeteoFetch())
      .mockResolvedValueOnce(
        mockGeminiResponse({
          headline: 'Tailored Delhi Smog Plan',
          summary: 'High smog today in Delhi.',
          top_3_keys: ['wear_n95_respirator', 'invented_key'],
          items: [
            {
              key: 'wear_n95_respirator',
              title: 'Wear an N95 mask outside',
              action: 'Use a snug N95 mask on your metro walk.',
              why_it_helps: 'Filters fine PM2.5.',
              personal_note: 'Keep a spare in your bag.',
            },
            {
              key: 'invented_key_should_be_dropped',
              title: 'Fake item',
              action: 'Fake',
              why_it_helps: 'Fake',
            },
          ],
        }),
      );

    const res = await request(app)
      .post(`/api/households/${HH_ID}/plan`)
      .set('Authorization', 'Bearer valid')
      .send({ language: 'en' });

    expect(res.status).toBe(200);
    expect(res.body.data.source).toBe('gemini');
    expect(res.body.data.headline).toBe('Tailored Delhi Smog Plan');
    expect(res.body.data.top_3_keys).not.toContain('invented_key');

    const n95Item = res.body.data.routines.find((i) => i.key === 'wear_n95_respirator');
    expect(n95Item.title).toBe('Wear an N95 mask outside');
    expect(n95Item.impact).toEqual(ACTION_CATALOG_BY_KEY.wear_n95_respirator.impact);
  });

  it('rejects banned medical or cloth-mask claims from Gemini and falls back cleanly', async () => {
    vi.spyOn(supabaseAdmin, 'from').mockImplementation((table) => {
      if (table === 'aq_households') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValue({ data: sampleHousehold, error: null }),
              }),
            }),
          }),
        };
      }
      return {
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
              }),
            }),
          }),
        }),
        upsert: vi.fn().mockImplementation((row) => ({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: row, error: null }),
          }),
        })),
      };
    });

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(mockOpenMeteoFetch())
      .mockResolvedValueOnce(
        mockGeminiResponse({
          headline: 'Unsafe advice',
          summary: 'You can stop your asthma medication today.',
          top_3_keys: ['wear_n95_respirator'],
          items: [
            {
              key: 'wear_n95_respirator',
              title: 'Cloth mask',
              action: 'A cloth mask protects against PM2.5.',
              why_it_helps: 'Stops all smoke.',
            },
          ],
        }),
      );

    const res = await request(app)
      .post(`/api/households/${HH_ID}/plan`)
      .set('Authorization', 'Bearer valid')
      .send({ language: 'hi' });

    expect(res.status).toBe(200);
    expect(res.body.data.source).toBe('fallback');
    expect(res.body.data.language_note).toMatch(/English/i);
  });

  it('returns cached plan under 3 hours unless force=true', async () => {
    const cachedPlan = {
      plan: { headline: 'Cached Headline', summary: 'Cached', top_3_keys: [], routines: [], indoor: [], swaps: [] },
      source: 'gemini',
      created_at: new Date().toISOString(),
      plan_date: '2026-11-29',
      preferred_language: 'en',
    };

    vi.spyOn(supabaseAdmin, 'from').mockImplementation((table) => {
      if (table === 'aq_households') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValue({ data: sampleHousehold, error: null }),
              }),
            }),
          }),
        };
      }
      return {
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValue({ data: cachedPlan, error: null }),
              }),
            }),
          }),
        }),
      };
    });

    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const res = await request(app)
      .post(`/api/households/${HH_ID}/plan`)
      .set('Authorization', 'Bearer valid')
      .send({ language: 'en', force: false });

    expect(res.status).toBe(200);
    expect(res.body.data.headline).toBe('Cached Headline');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('validates action_key on POST /actions and handles GET/DELETE /actions', async () => {
    vi.spyOn(supabaseAdmin, 'from').mockImplementation((table) => {
      if (table === 'aq_households') {
        return {
          select: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValue({ data: sampleHousehold, error: null }),
              }),
            }),
          }),
        };
      }
      return {
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
              }),
            }),
            gte: vi.fn().mockReturnValue({
              order: vi.fn().mockResolvedValue({
                data: [{ action_key: 'wet_mop_damp_dust', completed_on: '2026-11-29' }],
                error: null,
              }),
            }),
          }),
        }),
        insert: vi.fn().mockReturnValue({
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({
              data: { id: 'act-1', action_key: 'wet_mop_damp_dust', completed_on: '2026-11-29' },
              error: null,
            }),
          }),
        }),
        delete: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockResolvedValue({ error: null }),
            }),
          }),
        }),
      };
    });

    const badRes = await request(app)
      .post(`/api/households/${HH_ID}/actions`)
      .set('Authorization', 'Bearer valid')
      .send({ action_key: 'not_a_real_key' });
    expect(badRes.status).toBe(400);

    const okRes = await request(app)
      .post(`/api/households/${HH_ID}/actions`)
      .set('Authorization', 'Bearer valid')
      .send({ action_key: 'wet_mop_damp_dust' });
    expect(okRes.status).toBe(201);

    const getRes = await request(app)
      .get(`/api/households/${HH_ID}/actions?days=7`)
      .set('Authorization', 'Bearer valid');
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.dates['2026-11-29']).toContain('wet_mop_damp_dust');

    const delRes = await request(app)
      .delete(`/api/households/${HH_ID}/actions/wet_mop_damp_dust`)
      .set('Authorization', 'Bearer valid');
    expect(delRes.status).toBe(200);
  });

  it('GET /api/households/:id/plan returns 404 PLAN_NOT_FOUND when missing and 200 when present', async () => {
    vi.spyOn(supabaseAdmin, 'from').mockImplementation((table) => {
      if (table === 'aq_households') return mockHouseholdLookupChain(sampleHousehold);
      return {
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValueOnce({ data: null, error: null }),
              }),
            }),
          }),
        }),
      };
    });

    const missRes = await request(app)
      .get(`/api/households/${HH_ID}/plan?language=en`)
      .set('Authorization', 'Bearer valid');
    expect(missRes.status).toBe(404);
    expect(missRes.body.error.code).toBe('PLAN_NOT_FOUND');

    vi.spyOn(supabaseAdmin, 'from').mockImplementation((table) => {
      if (table === 'aq_households') return mockHouseholdLookupChain(sampleHousehold);
      return {
        select: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            eq: vi.fn().mockReturnValue({
              eq: vi.fn().mockReturnValue({
                maybeSingle: vi.fn().mockResolvedValueOnce({
                  data: {
                    plan: { headline: 'Stored Plan', summary: 'Stored', top_3_keys: [] },
                    source: 'gemini',
                    created_at: '2026-11-29T05:00:00Z',
                    plan_date: '2026-11-29',
                    preferred_language: 'en',
                  },
                  error: null,
                }),
              }),
            }),
          }),
        }),
      };
    });

    const hitRes = await request(app)
      .get(`/api/households/${HH_ID}/plan?language=en`)
      .set('Authorization', 'Bearer valid');
    expect(hitRes.status).toBe(200);
    expect(hitRes.body.data.headline).toBe('Stored Plan');
    expect(hitRes.body.data.source).toBe('gemini');
  });
});

