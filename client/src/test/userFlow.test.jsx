import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import Setup from '../pages/Setup';
import AppShell from '../components/layout/AppShell/AppShell';
import Today from '../pages/dashboard/Today';
import Plan from '../pages/dashboard/Plan';
import Impact from '../pages/dashboard/Impact';
import * as AuthContextModule from '../context/AuthContext';
import * as HouseholdContextModule from '../context/HouseholdContext';
import * as ApiModule from '../lib/api';

const HH_ID = '550e8400-e29b-41d4-a716-446655440000';

describe('End-to-end mocked user flow', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('completes Setup wizard -> Today -> Plan (mark action done) -> Impact showing estimate', async () => {
    const householdObj = {
      id: HH_ID,
      name: 'My Delhi Home',
      city_name: 'Delhi',
      country: 'India',
      timezone: 'Asia/Kolkata',
      preferred_language: 'en',
      share_token: 'tok-1234',
    };

    const householdsState = [];
    const actionsDone = [];

    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: { id: 'user-1', email: 'test@saans.app' },
      isGuest: false,
      signOut: vi.fn(),
    });

    const createHousehold = vi.fn(async () => {
      householdsState.push(householdObj);
      return householdObj;
    });

    vi.spyOn(HouseholdContextModule, 'useHousehold').mockImplementation(() => ({
      households: householdsState,
      canAddHousehold: true,
      createHousehold,
      updateHousehold: vi.fn(),
    }));

    vi.spyOn(ApiModule, 'apiFetch').mockImplementation(async (path, opts) => {
      if (path.startsWith('/geo/search')) {
        return {
          data: [
            {
              name: 'Delhi',
              state: 'Delhi',
              country: 'India',
              latitude: 28.61,
              longitude: 77.21,
              timezone: 'Asia/Kolkata',
            },
          ],
        };
      }
      if (path.endsWith('/today')) {
        return {
          data: {
            household: householdObj,
            summary: { riskLevel: 'high', sensitivity: 'standard', reason: 'Elevated PM2.5 today.' },
            air: {
              available: true,
              source: 'Open-Meteo',
              fetchedAt: '2026-11-29T05:00:00Z',
              timezone: 'Asia/Kolkata',
              current_aqi: 165,
              band: 'unhealthy',
              band_label: 'Unhealthy',
              dominant_pollutant: { key: 'pm2_5', label: 'PM2.5', value: 82, unit: 'µg/m³' },
              pollutants: { pm2_5: 82, pm10: 140, no2: 32, o3: 24 },
              hourly: [
                { time: '2026-11-29T06:00:00Z', aqi: 120, band: 'sensitive', band_label: 'Sensitive' },
              ],
            },
            windows: {
              outdoor_exercise: { hasSafeWindow: false, message: 'Skip outdoor exercise today.' },
              ventilation: { hasSafeWindow: false, message: 'Keep windows closed.' },
              children_play: { hasSafeWindow: false, message: 'Keep play indoors.' },
            },
          },
        };
      }
      if (path.includes('/plan')) {
        return {
          data: {
            headline: 'Protect indoors today',
            summary: 'AQI is elevated across Delhi.',
            source: 'catalog',
            created_at: '2026-11-29T05:00:00Z',
            top_3_keys: ['work_from_home_severe_days'],
            routines: [
              {
                key: 'work_from_home_severe_days',
                category: 'routines',
                title: 'Work from home on severe air days',
                action: 'Skip the road commute when AQI spikes.',
                why_it_helps: 'Cuts commute exposure and tailpipe emissions.',
                effort: 'medium',
                when_text: 'Severe AQI days',
                impact: {
                  health: { level: 'high', summary_en: 'Avoids peak traffic PM2.5.' },
                  cost_inr: { kind: 'saves', min: 100, max: 350, period: 'week' },
                  emissions: { level: 'medium', direction: 'reduces', summary_en: 'Avoids commute emissions.' },
                  assumptions: ['Based on a typical 10–20 km daily commute.'],
                },
              },
            ],
            indoor: [],
            swaps: [],
          },
        };
      }
      if (path.endsWith('/actions') && opts?.method === 'POST') {
        const body = JSON.parse(opts.body);
        if (!actionsDone.includes(body.action_key)) actionsDone.push(body.action_key);
        return { success: true };
      }
      if (path.includes('/actions')) {
        return {
          data: {
            todayDate: '2026-11-29',
            today: [...actionsDone],
            dates: actionsDone.length > 0 ? { '2026-11-29': [...actionsDone] } : {},
          },
        };
      }
      return { data: null };
    });

    render(
      <MemoryRouter initialEntries={['/onboarding']}>
        <Routes>
          <Route path="/onboarding" element={<Setup />} />
          <Route path="/dashboard/:householdId" element={<AppShell />}>
            <Route path="today" element={<Today />} />
            <Route path="plan" element={<Plan />} />
            <Route path="impact" element={<Impact />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    // Step 1: Location quick pick + select option + Next
    fireEvent.click(screen.getByRole('button', { name: 'Delhi' }));
    await waitFor(() => {
      expect(screen.getByRole('option', { name: /delhi/i })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('option', { name: /delhi/i }));
    await waitFor(() => {
      expect(screen.getByText(/selected location:/i)).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /^next$/i }));

    // Step 2 -> Step 3 -> Step 4 -> Submit
    fireEvent.click(screen.getByRole('button', { name: /^next$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^next$/i }));
    fireEvent.click(screen.getByRole('button', { name: /save & view today's air/i }));

    // Landed on Today page
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: /delhi/i })).toBeInTheDocument();
    });
    expect(createHousehold).toHaveBeenCalledTimes(1);

    // Navigate to Plan tab
    fireEvent.click(screen.getAllByRole('link', { name: /plan/i })[0]);
    await waitFor(() => {
      expect(screen.getByText('Work from home on severe air days')).toBeInTheDocument();
    });

    // Mark action done
    fireEvent.click(screen.getByRole('button', { name: /mark as done/i }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /done/i })).toHaveAttribute('aria-pressed', 'true');
    });

    // Navigate to Impact tab and verify estimate appears
    fireEvent.click(screen.getAllByRole('link', { name: /impact/i })[0]);
    await waitFor(() => {
      expect(screen.getByText(/1-day streak/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/About ₹100 to ₹350 saved per week, estimated/i)).toBeInTheDocument();
  });
});

