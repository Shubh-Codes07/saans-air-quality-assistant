import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act, renderHook } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import TopActionsCard from '../pages/dashboard/components/TopActionsCard';
import CommunityShareCard from '../pages/dashboard/components/CommunityShareCard';
import SetupLifestyleStep from '../pages/setup/SetupLifestyleStep';
import SetupHouseholdStep from '../pages/setup/SetupHouseholdStep';
import Setup from '../pages/Setup';
import CommunityShare from '../pages/CommunityShare';
import { useTheme } from '../hooks/useTheme';
import * as AuthContextModule from '../context/AuthContext';
import * as HouseholdContextModule from '../context/HouseholdContext';
import * as apiModule from '../lib/api';

describe('Dashboard & Setup components and hooks', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('TopActionsCard renders populated top 3 actions and empty fallback', () => {
    const { rerender } = render(
      <MemoryRouter>
        <TopActionsCard
          householdId="hh-1"
          planPreview={{
            top_3_keys: ['k1', 'k2', 'k3', 'k4'],
            routines: [{ key: 'k1', title: 'Action One' }],
            indoor: [{ key: 'k2', title: 'Action Two' }],
            swaps: [{ key: 'k3', title: 'Action Three' }],
          }}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('Action One')).toBeInTheDocument();
    expect(screen.getByText('Action Two')).toBeInTheDocument();
    expect(screen.getByText('Action Three')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /view full daily plan/i })).toHaveAttribute(
      'href',
      '/dashboard/hh-1/plan',
    );

    rerender(
      <MemoryRouter>
        <TopActionsCard householdId="hh-1" planPreview={null} />
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: /generate today's plan/i })).toHaveAttribute(
      'href',
      '/dashboard/hh-1/plan',
    );
  });

  it('CommunityShareCard handles copy state, shareError, and reset confirmation flow', () => {
    const onCopyLink = vi.fn();
    const onRequestReset = vi.fn();
    const onConfirmReset = vi.fn();
    const onCancelReset = vi.fn();

    const { rerender } = render(
      <CommunityShareCard
        copiedLink={false}
        confirmReset={false}
        resettingToken={false}
        shareError="Clipboard permission denied"
        onCopyLink={onCopyLink}
        onRequestReset={onRequestReset}
        onConfirmReset={onConfirmReset}
        onCancelReset={onCancelReset}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Clipboard permission denied');
    fireEvent.click(screen.getByRole('button', { name: /copy link/i }));
    expect(onCopyLink).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /reset link/i }));
    expect(onRequestReset).toHaveBeenCalledTimes(1);

    rerender(
      <CommunityShareCard
        copiedLink={true}
        confirmReset={true}
        resettingToken={false}
        shareError=""
        onCopyLink={onCopyLink}
        onRequestReset={onRequestReset}
        onConfirmReset={onConfirmReset}
        onCancelReset={onCancelReset}
      />,
    );

    expect(screen.getByRole('button', { name: /copied link/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /confirm reset/i }));
    expect(onConfirmReset).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onCancelReset).toHaveBeenCalledTimes(1);
  });

  it('SetupLifestyleStep and SetupHouseholdStep invoke onChange for all controls', () => {
    const onChange = vi.fn();
    render(
      <SetupLifestyleStep
        form={{
          commute_mode: 'public_transit',
          cooking_fuel: 'lpg',
          heating_method: 'none',
          home_type: 'apartment',
          has_air_purifier: false,
          preferred_language: 'en',
        }}
        errors={{}}
        onChange={onChange}
      />,
    );

    fireEvent.change(screen.getByLabelText(/primary commute mode/i), {
      target: { value: 'car' },
    });
    expect(onChange).toHaveBeenCalledWith('commute_mode', 'car');

    fireEvent.change(screen.getByLabelText(/primary cooking fuel/i), {
      target: { value: 'induction' },
    });
    expect(onChange).toHaveBeenCalledWith('cooking_fuel', 'induction');

    fireEvent.change(screen.getByLabelText(/indoor heating method/i), {
      target: { value: 'electric' },
    });
    expect(onChange).toHaveBeenCalledWith('heating_method', 'electric');

    fireEvent.change(screen.getByLabelText(/home type/i), {
      target: { value: 'independent_house' },
    });
    expect(onChange).toHaveBeenCalledWith('home_type', 'independent_house');

    fireEvent.click(screen.getByLabelText(/hepa air purifier/i));
    expect(onChange).toHaveBeenCalledWith('has_air_purifier', true);

    fireEvent.change(screen.getByLabelText(/preferred language/i), {
      target: { value: 'hi' },
    });
    expect(onChange).toHaveBeenCalledWith('preferred_language', 'hi');

    const onHouseholdChange = vi.fn();
    render(
      <SetupHouseholdStep
        form={{
          has_children: false,
          has_elderly: false,
          has_breathing_sensitivity: false,
        }}
        onChange={onHouseholdChange}
      />,
    );

    fireEvent.click(screen.getByLabelText(/children/i));
    expect(onHouseholdChange).toHaveBeenCalledWith('has_children', true);

    fireEvent.click(screen.getByLabelText(/older adults/i));
    expect(onHouseholdChange).toHaveBeenCalledWith('has_elderly', true);

    fireEvent.click(screen.getByLabelText(/sensitive to polluted air/i));
    expect(onHouseholdChange).toHaveBeenCalledWith('has_breathing_sensitivity', true);
  });

  it('SetupLocationStep supports ArrowDown, ArrowUp, Enter, and Escape keyboard navigation', async () => {
    vi.spyOn(HouseholdContextModule, 'useHousehold').mockReturnValue({
      households: [],
      createHousehold: vi.fn(),
    });
    vi.spyOn(apiModule, 'apiFetch').mockResolvedValue({
      data: [
        { name: 'Delhi', state: 'Delhi', country: 'India', latitude: 28.61, longitude: 77.21, timezone: 'Asia/Kolkata' },
        { name: 'Dehradun', state: 'Uttarakhand', country: 'India', latitude: 30.31, longitude: 78.03, timezone: 'Asia/Kolkata' },
      ],
    });

    render(
      <MemoryRouter>
        <Setup />
      </MemoryRouter>,
    );

    const input = screen.getByRole('combobox', { name: /search your city/i });
    fireEvent.change(input, { target: { value: 'De' } });

    await waitFor(() => {
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });

    expect(input).toHaveAttribute('aria-activedescendant', 'city-option-0');

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input).toHaveAttribute('aria-activedescendant', 'city-option-1');

    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input).toHaveAttribute('aria-activedescendant', 'city-option-0');

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    // Re-trigger search and select with Enter
    fireEvent.change(input, { target: { value: 'Del' } });
    await waitFor(() => {
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(screen.getByText(/selected location:/i)).toBeInTheDocument();
  });

  it('CommunityShare renders 404 not found and temporary unavailable states', async () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null,
      signInAsGuest: vi.fn(),
    });

    const notFoundErr = new Error('Not found');
    notFoundErr.status = 404;
    const apiSpy = vi.spyOn(apiModule, 'apiFetch').mockRejectedValueOnce(notFoundErr);

    const { unmount } = render(
      <MemoryRouter initialEntries={['/share/missing-token']}>
        <Routes>
          <Route path="/share/:shareToken" element={<CommunityShare />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /community link not found/i })).toBeInTheDocument();
    });
    unmount();

    const unavailableErr = new Error('Open-Meteo timeout');
    unavailableErr.status = 503;
    apiSpy.mockRejectedValueOnce(unavailableErr);

    render(
      <MemoryRouter initialEntries={['/share/temp-down']}>
        <Routes>
          <Route path="/share/:shareToken" element={<CommunityShare />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/open-meteo timeout/i)).toBeInTheDocument();
    });
  });

  it('useTheme updates when system color scheme changes if no explicit preference is saved', () => {
    let changeHandler = null;
    const addEventListener = vi.fn((ev, cb) => {
      if (ev === 'change') changeHandler = cb;
    });
    const removeEventListener = vi.fn();

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockReturnValue({
        matches: false,
        addEventListener,
        removeEventListener,
      }),
    });

    const { result, unmount } = renderHook(() => useTheme());
    expect(result.current.theme).toBe('light');

    // Simulate OS change when user hasn't explicitly saved a preference
    localStorage.removeItem('saans-theme');
    act(() => {
      changeHandler({ matches: true });
    });
    expect(result.current.theme).toBe('dark');

    unmount();
    expect(removeEventListener).toHaveBeenCalledTimes(1);
  });
});

