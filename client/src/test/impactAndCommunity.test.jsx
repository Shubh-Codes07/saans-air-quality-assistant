import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import Impact from '../pages/dashboard/Impact';
import CommunityShare from '../pages/CommunityShare';
import * as ApiModule from '../lib/api';
import * as AuthContextModule from '../context/AuthContext';

const VALID_HH_ID = '11111111-1111-4111-8111-111111111111';

describe('Impact Page & Public Community Page', () => {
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
  });

  it('Impact page shows friendly empty state linking to Plan when nothing is done', async () => {
    vi.spyOn(ApiModule, 'apiFetch').mockResolvedValue({
      data: { todayDate: '2026-11-29', today: [], dates: {} },
    });

    render(
      <MemoryRouter initialEntries={[`/dashboard/${VALID_HH_ID}/impact`]}>
        <Routes>
          <Route path="/dashboard/:householdId/impact" element={<Impact />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Start small—every cleaner breath counts/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Explore today's plan/i })).toHaveAttribute(
      'href',
      `/dashboard/${VALID_HH_ID}/plan`,
    );
  });

  it('Impact page renders streak, 7-day strip, estimated cost range, and assumptions disclosure', async () => {
    vi.spyOn(ApiModule, 'apiFetch').mockResolvedValue({
      data: {
        todayDate: '2026-11-29',
        today: ['work_from_home_severe_days'],
        dates: {
          '2026-11-28': ['wet_mop_damp_dust'],
          '2026-11-29': ['work_from_home_severe_days'],
        },
      },
    });

    render(
      <MemoryRouter initialEntries={[`/dashboard/${VALID_HH_ID}/impact`]}>
        <Routes>
          <Route path="/dashboard/:householdId/impact" element={<Impact />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText(/2-day streak/i)).toBeInTheDocument();
    expect(screen.getByText(/About ₹100 to ₹350 saved per week, estimated/i)).toBeInTheDocument();
    expect(screen.getByText('How we estimate this')).toBeInTheDocument();
  });

  it('CommunityShare renders city AQI hero, safe windows, neighbour actions, and unavailable state', async () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null,
      signInAsGuest: vi.fn(),
    });

    vi.spyOn(ApiModule, 'apiFetch').mockResolvedValueOnce({
      data: {
        city_name: 'Bengaluru',
        country: 'India',
        air: {
          available: true,
          source: 'Open-Meteo',
          fetchedAt: '2026-11-29T05:00:00Z',
          timezone: 'Asia/Kolkata',
          current_aqi: 75,
          band: 'moderate',
          band_label: 'Moderate',
          dominant_pollutant: { key: 'pm2_5', label: 'PM2.5', value: 23, unit: 'µg/m³' },
        },
        windows: {
          outdoor_exercise: {
            hasSafeWindow: true,
            safeWindows: [{ startLabel: '06:00', endLabel: '09:00', avgAqi: 55 }],
          },
          ventilation: { hasSafeWindow: false, message: 'No safe window today.' },
        },
        community_actions: [
          {
            key: 'never_burn_waste_or_leaves',
            title: 'Compost dry leaves and never burn waste',
            action: 'Bag dry leaves.',
            why_it_helps: 'Prevents dense smoke.',
            impact: {
              health: { summary_en: 'Prevents smoke plumes.' },
              emissions: { summary_en: 'Cuts black carbon.' },
            },
          },
        ],
      },
    });

    render(
      <MemoryRouter initialEntries={['/c/abc123token123456']}>
        <Routes>
          <Route path="/c/:shareToken" element={<CommunityShare />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: /Bengaluru, India — Community Air Today/i })).toBeInTheDocument();
    expect(screen.getByText('75')).toBeInTheDocument();
    expect(screen.getByText(/What neighbours can do today/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Get your own household plan/i })).toBeInTheDocument();
  });
});

