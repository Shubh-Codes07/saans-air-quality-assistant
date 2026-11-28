import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';
import { supabaseAdmin } from '../lib/supabase.js';
import { clearAirQualityCache } from '../services/airDataService.js';

const HH_ID = '11111111-1111-4111-8111-111111111111';

const sampleHousehold = {
  id: HH_ID,
  city_name: 'Bengaluru',
  country: 'India',
  latitude: 12.9716,
  longitude: 77.5946,
  timezone: 'Asia/Kolkata',
  has_children: true,
  has_elderly: false,
  has_breathing_sensitivity: false,
  commute_mode: 'public_transport',
  cooking_fuel: 'lpg',
  heating_method: 'none',
  has_air_purifier: false,
  home_type: 'apartment',
  preferred_language: 'en',
  share_token: 'abc123token',
  created_at: '2026-11-28T00:00:00Z',
  updated_at: '2026-11-28T00:00:00Z',
};

describe('Households API', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearAirQualityCache();
    vi.spyOn(supabaseAdmin.auth, 'getUser').mockResolvedValue({
      data: { user: { id: 'owner-1' } },
      error: null,
    });
  });

  it('enforces the 3-household cap per user on POST /api/households', async () => {
    vi.spyOn(supabaseAdmin, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ count: 3, error: null }),
      }),
    });

    const res = await request(app)
      .post('/api/households')
      .set('Authorization', 'Bearer valid')
      .send({
        city_name: 'Delhi',
        latitude: 28.65,
        longitude: 77.23,
        commute_mode: 'car',
        cooking_fuel: 'png',
      });

    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('HOUSEHOLD_LIMIT_EXCEEDED');
  });

  it('creates a household setting owner_id from req.user', async () => {
    let insertedPayload = null;
    const fromMock = vi.fn().mockImplementation(() => ({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockResolvedValue({ count: 0, error: null }),
      }),
      insert: vi.fn().mockImplementation((payload) => {
        insertedPayload = payload;
        return {
          select: vi.fn().mockReturnValue({
            single: vi.fn().mockResolvedValue({ data: sampleHousehold, error: null }),
          }),
        };
      }),
    }));
    vi.spyOn(supabaseAdmin, 'from').mockImplementation(fromMock);

    const res = await request(app)
      .post('/api/households')
      .set('Authorization', 'Bearer valid')
      .send({
        city_name: 'Bengaluru',
        latitude: 12.9716,
        longitude: 77.5946,
        commute_mode: 'public_transport',
        cooking_fuel: 'lpg',
        owner_id: 'attacker-id',
      });

    expect(res.status).toBe(201);
    expect(insertedPayload.owner_id).toBe('owner-1');
    expect(insertedPayload.share_token).toMatch(/^[a-f0-9]{48}$/);
  });

  it('returns 404 when accessing another user household (ownership isolation)', async () => {
    vi.spyOn(supabaseAdmin, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
          }),
        }),
      }),
    });

    const res = await request(app)
      .get(`/api/households/${HH_ID}`)
      .set('Authorization', 'Bearer valid');

    expect(res.status).toBe(404);
  });

  it('updates, regenerates share token, and deletes owned households', async () => {
    const maybeSingleMock = vi.fn().mockResolvedValue({
      data: { ...sampleHousehold, commute_mode: 'cycle' },
      error: null,
    });
    vi.spyOn(supabaseAdmin, 'from').mockReturnValue({
      update: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({ maybeSingle: maybeSingleMock }),
          }),
        }),
      }),
      delete: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            select: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue({ data: { id: HH_ID }, error: null }),
            }),
          }),
        }),
      }),
    });

    const patchRes = await request(app)
      .patch(`/api/households/${HH_ID}`)
      .set('Authorization', 'Bearer valid')
      .send({ commute_mode: 'cycle' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.commute_mode).toBe('cycle');

    const regenRes = await request(app)
      .post(`/api/households/${HH_ID}/regenerate-share-token`)
      .set('Authorization', 'Bearer valid');
    expect(regenRes.status).toBe(200);

    const delRes = await request(app)
      .delete(`/api/households/${HH_ID}`)
      .set('Authorization', 'Bearer valid');
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.id).toBe(HH_ID);
  });

  it('returns air data, summary, and windows on GET /api/households/:id/today', async () => {
    vi.spyOn(supabaseAdmin, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValue({ data: sampleHousehold, error: null }),
          }),
        }),
      }),
    });

    const times = Array.from({ length: 24 }, (_, i) => `2026-11-28T${String(i).padStart(2, '0')}:00`);
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        timezone: 'Asia/Kolkata',
        current: { time: '2026-11-28T09:00', pm2_5: 22, us_aqi: 72 },
        hourly: {
          time: times,
          pm2_5: times.map(() => 20),
          us_aqi: times.map((_, i) => (i < 6 ? 45 : 120)),
        },
      }),
    });

    const res = await request(app)
      .get(`/api/households/${HH_ID}/today`)
      .set('Authorization', 'Bearer valid');

    expect(res.status).toBe(200);
    expect(res.body.data.air.available).toBe(true);
    expect(res.body.data.air.hourly).toHaveLength(24);
    expect(res.body.data.summary).toHaveProperty('riskLevel');
    expect(res.body.data.windows).toHaveProperty('outdoor_exercise');
    expect(res.body.data.windows).toHaveProperty('ventilation');
  });

  it('returns structured unavailable response when Open-Meteo fails on /today', async () => {
    vi.spyOn(supabaseAdmin, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockReturnValue({
            maybeSingle: vi.fn().mockResolvedValue({ data: sampleHousehold, error: null }),
          }),
        }),
      }),
    });

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({ ok: false, status: 503 });

    const res = await request(app)
      .get(`/api/households/${HH_ID}/today`)
      .set('Authorization', 'Bearer valid');

    expect(res.status).toBe(200);
    expect(res.body.data.air.available).toBe(false);
    expect(res.body.data.air.message).toMatch(/unavailable/i);
    expect(res.body.data.summary).toBeNull();
    expect(res.body.data.windows).toBeNull();
  });
});

