import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from '../app.js';
import { supabaseAdmin } from '../lib/supabase.js';
import { fetchAirQuality, clearAirQualityCache } from '../services/airDataService.js';

function makeOpenMeteoAirPayload() {
  const times = Array.from({ length: 48 }, (_, i) => {
    const day = i < 24 ? '2026-11-28' : '2026-11-29';
    const hr = String(i % 24).padStart(2, '0');
    return `${day}T${hr}:00`;
  });

  return {
    timezone: 'Asia/Kolkata',
    current: {
      time: '2026-11-28T10:00',
      pm2_5: 55.2,
      pm10: 92.4,
      nitrogen_dioxide: 24.1,
      sulphur_dioxide: 7.5,
      carbon_monoxide: 510,
      ozone: 42.0,
      us_aqi: 149,
    },
    hourly: {
      time: times,
      pm2_5: times.map((_, i) => 40 + (i % 10)),
      pm10: times.map((_, i) => 70 + (i % 15)),
      nitrogen_dioxide: times.map(() => 20),
      sulphur_dioxide: times.map(() => 6),
      carbon_monoxide: times.map(() => 480),
      ozone: times.map(() => 38),
      us_aqi: times.map((_, i) => 110 + (i % 20)),
    },
  };
}

describe('Air Data Service & Geo Search', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearAirQualityCache();
  });

  describe('GET /api/geo/search', () => {
    it('requires authentication and validates query length', async () => {
      const unauth = await request(app).get('/api/geo/search?q=Delhi');
      expect(unauth.status).toBe(401);

      vi.spyOn(supabaseAdmin.auth, 'getUser').mockResolvedValue({
        data: { user: { id: 'user-1' } },
        error: null,
      });

      const shortQ = await request(app)
        .get('/api/geo/search?q=a')
        .set('Authorization', 'Bearer valid');
      expect(shortQ.status).toBe(400);
    });

    it('returns up to 5 normalized city results', async () => {
      vi.spyOn(supabaseAdmin.auth, 'getUser').mockResolvedValue({
        data: { user: { id: 'user-1' } },
        error: null,
      });

      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          results: [
            {
              name: 'Delhi',
              admin1: 'Delhi',
              country: 'India',
              latitude: 28.65,
              longitude: 77.23,
              timezone: 'Asia/Kolkata',
            },
          ],
        }),
      });

      const res = await request(app)
        .get('/api/geo/search?q=Delhi')
        .set('Authorization', 'Bearer valid');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0]).toEqual({
        name: 'Delhi',
        admin1: 'Delhi',
        country: 'India',
        latitude: 28.65,
        longitude: 77.23,
        timezone: 'Asia/Kolkata',
      });
    });
  });

  describe('fetchAirQuality', () => {
    it('normalizes Open-Meteo response and serves subsequent nearby calls from cache', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => makeOpenMeteoAirPayload(),
      });

      const first = await fetchAirQuality(28.651, 77.231);
      expect(first.source).toBe('Open-Meteo');
      expect(first.hourly).toHaveLength(48);
      expect(first.current.aqi).toBe(149);
      expect(fetchSpy).toHaveBeenCalledTimes(1);

      // Rounded to 28.65, 77.23 -> cache hit
      const second = await fetchAirQuality(28.654, 77.234);
      expect(second.fetchedAt).toBe(first.fetchedAt);
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    it('throws 502 AIR_PROVIDER_ERROR on malformed response, timeout, or HTTP error', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ unexpected: true }),
      });
      await expect(fetchAirQuality(12.97, 77.59)).rejects.toMatchObject({
        statusCode: 502,
        code: 'AIR_PROVIDER_ERROR',
      });

      const abortErr = new Error('Aborted');
      abortErr.name = 'AbortError';
      vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(abortErr);
      await expect(fetchAirQuality(13.08, 80.27)).rejects.toMatchObject({
        statusCode: 502,
        code: 'AIR_PROVIDER_ERROR',
      });

      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
        ok: false,
        status: 500,
      });
      await expect(fetchAirQuality(19.07, 72.87)).rejects.toMatchObject({
        statusCode: 502,
        code: 'AIR_PROVIDER_ERROR',
      });
    });
  });
});

