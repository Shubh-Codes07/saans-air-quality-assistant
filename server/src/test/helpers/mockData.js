import { vi } from 'vitest';

export const SAMPLE_HOUSEHOLD_ID = '11111111-1111-4111-8111-111111111111';

export const SAMPLE_HOUSEHOLD = {
  id: SAMPLE_HOUSEHOLD_ID,
  owner_id: 'owner-1',
  city_name: 'Delhi',
  country: 'India',
  latitude: 28.65,
  longitude: 77.23,
  timezone: 'Asia/Kolkata',
  has_children: true,
  has_elderly: false,
  has_breathing_sensitivity: false,
  commute_mode: 'public_transport',
  cooking_fuel: 'png',
  heating_method: 'none',
  has_air_purifier: false,
  home_type: 'apartment',
  preferred_language: 'en',
  share_token: 'abc123token',
  created_at: '2026-11-28T00:00:00Z',
  updated_at: '2026-11-28T00:00:00Z',
};

export function mockOpenMeteoFetch({ aqi = 165, pm2_5 = 75 } = {}) {
  const times = Array.from({ length: 24 }, (_, i) => `2026-11-29T${String(i).padStart(2, '0')}:00`);
  return {
    ok: true,
    status: 200,
    json: async () => ({
      timezone: 'Asia/Kolkata',
      current: { time: '2026-11-29T09:00', pm2_5, us_aqi: aqi },
      hourly: {
        time: times,
        pm2_5: times.map(() => pm2_5),
        us_aqi: times.map(() => aqi),
      },
    }),
  };
}

export function mockGeminiJsonResponse(payloadObj) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      candidates: [{ content: { parts: [{ text: JSON.stringify(payloadObj) }] } }],
    }),
  };
}

export function mockHouseholdLookupChain(householdOrNull) {
  return {
    select: vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          maybeSingle: vi.fn().mockResolvedValue({ data: householdOrNull, error: null }),
        }),
      }),
    }),
  };
}

