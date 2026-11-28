import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';
import { supabaseAdmin } from '../lib/supabase.js';
import { clearAirQualityCache } from '../services/airDataService.js';

const VALID_TOKEN = 'a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4';

function mockOpenMeteo75() {
  const times = Array.from({ length: 24 }, (_, i) => `2026-11-29T${String(i).padStart(2, '0')}:00`);
  return {
    ok: true,
    status: 200,
    json: async () => ({
      timezone: 'Asia/Kolkata',
      current: { time: '2026-11-29T10:00', pm2_5: 23, us_aqi: 75 },
      hourly: {
        time: times,
        pm2_5: times.map(() => 23),
        us_aqi: times.map(() => 75),
      },
    }),
  };
}

describe('Public Shared Community API (GET /api/shared/:shareToken)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearAirQualityCache();
  });

  it('returns strictly whitelisted fields using standard thresholds and leaks no private data', async () => {
    vi.spyOn(supabaseAdmin, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          maybeSingle: vi.fn().mockResolvedValue({
            data: {
              city_name: 'Bengaluru',
              country: 'India',
              latitude: 12.97,
              longitude: 77.59,
              timezone: 'Asia/Kolkata',
            },
            error: null,
          }),
        }),
      }),
    });

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(mockOpenMeteo75());

    const res = await request(app).get(`/api/shared/${VALID_TOKEN}`);

    expect(res.status).toBe(200);
    expect(Object.keys(res.body.data).sort()).toEqual([
      'air',
      'city_name',
      'community_actions',
      'country',
      'windows',
    ]);
    expect(res.body.data.owner_id).toBeUndefined();
    expect(res.body.data.latitude).toBeUndefined();
    expect(res.body.data.longitude).toBeUndefined();
    expect(res.body.data.has_children).toBeUndefined();
    expect(res.body.data.preferred_language).toBeUndefined();
    expect(res.body.data.community_actions.length).toBeGreaterThanOrEqual(3);
    // Standard household at AQI 75 has a safe outdoor_exercise window
    expect(res.body.data.windows.outdoor_exercise.hasSafeWindow).toBe(true);
  });

  it('returns 404 for unknown or rotated-away tokens', async () => {
    vi.spyOn(supabaseAdmin, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
        }),
      }),
    });

    const badFormat = await request(app).get('/api/shared/short');
    expect(badFormat.status).toBe(404);

    const notFound = await request(app).get(`/api/shared/${VALID_TOKEN}`);
    expect(notFound.status).toBe(404);
  });

  it('returns 502 unavailable state when Open-Meteo fails', async () => {
    vi.spyOn(supabaseAdmin, 'from').mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          maybeSingle: vi.fn().mockResolvedValue({
            data: {
              city_name: 'Delhi',
              country: 'India',
              latitude: 28.65,
              longitude: 77.23,
              timezone: 'Asia/Kolkata',
            },
            error: null,
          }),
        }),
      }),
    });

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({ ok: false, status: 503 });

    const res = await request(app).get(`/api/shared/${VALID_TOKEN}`);
    expect(res.status).toBe(502);
    expect(res.body.data.air.available).toBe(false);
    expect(res.body.data.city_name).toBe('Delhi');
  });
});

