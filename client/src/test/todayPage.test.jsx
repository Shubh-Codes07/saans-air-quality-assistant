import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import Today from '../pages/dashboard/Today';
import AppShell from '../components/layout/AppShell/AppShell';
import * as ApiModule from '../lib/api';
import * as AuthContextModule from '../context/AuthContext';
import * as HouseholdContextModule from '../context/HouseholdContext';

const VALID_HH_ID = '11111111-1111-4111-8111-111111111111';

function renderToday(householdId = VALID_HH_ID) {
  return render(
    <MemoryRouter initialEntries={[`/dashboard/${householdId}/today`]}>
      <Routes>
        <Route path="/dashboard" element={<div>Dashboard Redirect Target</div>} />
        <Route path="/dashboard/:householdId/today" element={<Today />} />
      </Routes>
    </MemoryRouter>,
  );
}

const normalTodayPayload = {
  household: {
    id: VALID_HH_ID,
    city_name: 'Bengaluru',
    country: 'India',
    timezone: 'Asia/Kolkata',
  },
  air: {
    available: true,
    source: 'Open-Meteo',
    fetchedAt: '2026-11-28T10:00:00Z',
    timezone: 'Asia/Kolkata',
    current: {
      time: '2026-11-28T15:00',
      aqi: 155,
      pm2_5: 62.4,
      pm10: 98.1,
      no2: 22.0,
      so2: 5.5,
      co: 410,
      o3: 44.0,
    },
    hourly: [
      { time: '2026-11-28T15:00', aqi: 155 },
      { time: '2026-11-28T16:00', aqi: 90 },
    ],
  },
  summary: {
    available: true,
    sensitivity: 'sensitive',
    peakAqi: 155,
    peakHour: '15:00',
    riskLevel: 'high',
    dominantPollutant: { key: 'pm2_5', label: 'PM2.5', value: 62.4, unit: 'µg/m³' },
    reason: 'Peak US AQI reaches 155 around 15:00 with PM2.5 as the primary driver.',
  },
  windows: {
    outdoor_exercise: {
      hasSafeWindow: true,
      safeWindows: [{ startTime: '2026-11-28T06:00', endTime: '2026-11-28T08:00', startLabel: '06:00', endLabel: '09:00', avgAqi: 42 }],
      avoidWindows: [{ startTime: '2026-11-28T15:00', endTime: '2026-11-28T17:00', startLabel: '15:00', endLabel: '18:00', avgAqi: 155 }],
      message: 'Best window: 06:00-09:00',
    },
    commute: { hasSafeWindow: true, safeWindows: [], avoidWindows: [], message: 'OK' },
    kids_outdoor_play: { hasSafeWindow: false, safeWindows: [], avoidWindows: [], message: 'No safe window today for kids outdoor play.' },
    ventilation: { hasSafeWindow: true, safeWindows: [], avoidWindows: [], message: 'OK' },
  },
};

describe('Today Dashboard Page', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders hero AQI, dominant pollutant, accessible forecast strip + hidden table, windows, and disclaimers', async () => {
    vi.spyOn(ApiModule, 'apiFetch').mockResolvedValue({ data: normalTodayPayload });

    renderToday();

    expect(await screen.findByRole('heading', { name: /Today in Bengaluru, India/i })).toBeInTheDocument();
    expect(screen.getAllByText('155').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Unhealthy').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Primary driver')).toBeInTheDocument();

    // Forecast bar aria-label
    const barBtn = screen.getByRole('button', { name: /3 PM \(current hour\), AQI 155, Unhealthy/i });
    expect(barBtn).toBeInTheDocument();

    // Visually hidden table alternative
    const table = screen.getByRole('table', { name: /24-hour hourly air quality forecast/i });
    expect(within(table).getByText('4 PM')).toBeInTheDocument();

    // Window formatting & no-safe-window message
    expect(screen.getByText(/6 AM to 9 AM/i)).toBeInTheDocument();
    expect(screen.getByText(/No safe window today for kids outdoor play/i)).toBeInTheDocument();

    // Source and medical disclaimer
    expect(screen.getByText(/Open-Meteo, modeled estimate, US AQI scale/i)).toBeInTheDocument();
    expect(screen.getByText(/not medical advice/i)).toBeInTheDocument();
  });

  it('renders friendly unavailable state with Retry button when air.available is false', async () => {
    vi.spyOn(ApiModule, 'apiFetch').mockResolvedValue({
      data: {
        household: { id: VALID_HH_ID, city_name: 'Delhi' },
        air: { available: false, source: 'Open-Meteo', message: 'Air quality provider timed out.' },
        summary: null,
        windows: null,
      },
    });

    renderToday();

    expect(await screen.findByRole('heading', { name: /Delhi — Air Data Unavailable/i })).toBeInTheDocument();
    expect(screen.getByText(/Air quality provider timed out/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Retry/i })).toBeInTheDocument();
  });

  it('redirects to /dashboard when :householdId is not a valid UUID', () => {
    const apiSpy = vi.spyOn(ApiModule, 'apiFetch');
    renderToday('demo');
    expect(screen.getByText('Dashboard Redirect Target')).toBeInTheDocument();
    expect(apiSpy).not.toHaveBeenCalled();
  });

  it('redirects to /dashboard when API returns 404', async () => {
    const notFoundErr = new Error('Household not found');
    notFoundErr.status = 404;
    vi.spyOn(ApiModule, 'apiFetch').mockRejectedValue(notFoundErr);

    renderToday(VALID_HH_ID);
    expect(await screen.findByText('Dashboard Redirect Target')).toBeInTheDocument();
  });

  it('AppShell redirects invalid householdId (e.g. demo) to /dashboard', () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: { id: 'u1' },
      isGuest: true,
      signOut: vi.fn(),
    });
    vi.spyOn(HouseholdContextModule, 'useHousehold').mockReturnValue({
      households: [],
      loading: false,
      error: null,
      canAddHousehold: true,
      refreshHouseholds: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/dashboard/demo/plan']}>
        <Routes>
          <Route path="/dashboard" element={<div>Dashboard Redirect Target</div>} />
          <Route path="/dashboard/:householdId" element={<AppShell />}>
            <Route path="plan" element={<div>Plan Page</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Dashboard Redirect Target')).toBeInTheDocument();
  });
});
