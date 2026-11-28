import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { axe } from 'vitest-axe';
import Landing from '../pages/Landing';
import Setup from '../pages/Setup';
import Today from '../pages/dashboard/Today';
import Plan from '../pages/dashboard/Plan';
import CommunityShare from '../pages/CommunityShare';
import * as AuthContextModule from '../context/AuthContext';
import * as HouseholdContextModule from '../context/HouseholdContext';
import * as ApiModule from '../lib/api';

const VALID_HH_ID = '11111111-1111-4111-8111-111111111111';

describe('Automated Accessibility (axe) checks', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query) => ({
        matches: false,
        media: query,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null,
      loading: false,
      signInAsGuest: vi.fn(),
    });
    vi.spyOn(HouseholdContextModule, 'useHousehold').mockReturnValue({
      households: [
        {
          id: VALID_HH_ID,
          city_name: 'Delhi',
          timezone: 'Asia/Kolkata',
          preferred_language: 'en',
        },
      ],
      loading: false,
      error: null,
      canAddHousehold: true,
      createHousehold: vi.fn(),
      updateHousehold: vi.fn(),
    });
  });

  it('Landing page has zero axe violations', async () => {
    const { container } = render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>,
    );
    const results = await axe(container);
    expect(results.violations).toEqual([]);
  });

  it('Setup page has zero axe violations', async () => {
    const { container } = render(
      <MemoryRouter>
        <Setup />
      </MemoryRouter>,
    );
    const results = await axe(container);
    expect(results.violations).toEqual([]);
  });

  it('Today page has zero axe violations', async () => {
    vi.spyOn(ApiModule, 'apiFetch').mockImplementation(async (url) => {
      if (url.includes('/today')) {
        return {
          data: {
            household: {
              id: VALID_HH_ID,
              city_name: 'Delhi',
              country: 'India',
              timezone: 'Asia/Kolkata',
              share_token: 'abc123token123456',
            },
            air: {
              available: true,
              source: 'Open-Meteo',
              fetchedAt: '2026-11-29T05:00:00Z',
              timezone: 'Asia/Kolkata',
              current: { aqi: 120, pm2_5: 45, pm10: 80, no2: 20, so2: 5, co: 400, o3: 35 },
              hourly: [{ time: '2026-11-29T10:00', aqi: 120 }],
            },
            summary: {
              available: true,
              sensitivity: 'standard',
              riskLevel: 'high',
              dominantPollutant: { key: 'pm2_5', label: 'PM2.5', value: 45, unit: 'µg/m³' },
              reason: 'Peak US AQI reaches 120.',
            },
            windows: {
              outdoor_exercise: { hasSafeWindow: false, safeWindows: [], avoidWindows: [], message: 'No safe window today.' },
              commute: { hasSafeWindow: true, safeWindows: [{ startLabel: '12:00', endLabel: '15:00', avgAqi: 90 }], avoidWindows: [] },
              kids_outdoor_play: { hasSafeWindow: false, safeWindows: [], avoidWindows: [], message: 'No safe window today.' },
              ventilation: { hasSafeWindow: true, safeWindows: [{ startLabel: '12:00', endLabel: '15:00', avgAqi: 90 }], avoidWindows: [] },
            },
          },
        };
      }
      return { data: null };
    });

    const { container } = render(
      <MemoryRouter initialEntries={[`/dashboard/${VALID_HH_ID}/today`]}>
        <Routes>
          <Route path="/dashboard/:householdId/today" element={<Today />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /Today in Delhi/i });
    const results = await axe(container);
    expect(results.violations).toEqual([]);
  });

  it('Plan page has zero axe violations', async () => {
    vi.spyOn(ApiModule, 'apiFetch').mockImplementation(async (url) => {
      if (url.includes('/actions')) return { data: { today: [] } };
      return {
        data: {
          headline: 'Delhi Daily Plan',
          summary: 'Plan summary.',
          source: 'gemini',
          created_at: '2026-11-29T05:00:00Z',
          top_3_keys: ['check_daily_forecast_first'],
          routines: [
            {
              key: 'check_daily_forecast_first',
              title: 'Check the hourly forecast',
              action: 'Review the best hours.',
              why_it_helps: 'Avoids spikes.',
              effort: 'free',
              impact: {
                health: { level: 'low', summary_en: 'Avoids spikes.' },
                cost_inr: { kind: 'free', min: 0, max: 0, period: 'day' },
                emissions: { level: 'none', direction: 'neutral', summary_en: 'Zero impact.' },
                assumptions: ['Based on 24h forecast.'],
              },
            },
          ],
          indoor: [],
          swaps: [],
        },
      };
    });

    const { container } = render(
      <MemoryRouter initialEntries={[`/dashboard/${VALID_HH_ID}/plan`]}>
        <Routes>
          <Route path="/dashboard/:householdId/plan" element={<Plan />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /Delhi Daily Plan/i });
    const results = await axe(container);
    expect(results.violations).toEqual([]);
  });

  it('CommunityShare page has zero axe violations', async () => {
    vi.spyOn(ApiModule, 'apiFetch').mockResolvedValue({
      data: {
        city_name: 'Bengaluru',
        country: 'India',
        air: {
          available: true,
          source: 'Open-Meteo',
          fetchedAt: '2026-11-29T05:00:00Z',
          timezone: 'Asia/Kolkata',
          current_aqi: 65,
          band: 'moderate',
          band_label: 'Moderate',
          dominant_pollutant: { key: 'pm2_5', label: 'PM2.5', value: 20, unit: 'µg/m³' },
        },
        windows: {
          outdoor_exercise: { hasSafeWindow: true, safeWindows: [{ startLabel: '06:00', endLabel: '09:00', avgAqi: 50 }] },
          ventilation: { hasSafeWindow: true, safeWindows: [{ startLabel: '12:00', endLabel: '15:00', avgAqi: 60 }] },
        },
        community_actions: [
          {
            key: 'never_burn_waste_or_leaves',
            title: 'Compost dry leaves',
            action: 'Bag dry leaves.',
            why_it_helps: 'Prevents smoke.',
            impact: {
              health: { summary_en: 'Prevents smoke.' },
              emissions: { summary_en: 'Cuts black carbon.' },
            },
          },
        ],
      },
    });

    const { container } = render(
      <MemoryRouter initialEntries={['/c/abc123token123456']}>
        <Routes>
          <Route path="/c/:shareToken" element={<CommunityShare />} />
        </Routes>
      </MemoryRouter>,
    );

    await screen.findByRole('heading', { name: /Bengaluru, India — Community Air Today/i });
    const results = await axe(container);
    expect(results.violations).toEqual([]);
  });
});

