import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Setup from '../pages/Setup';
import * as HouseholdContextModule from '../context/HouseholdContext';
import * as ApiModule from '../lib/api';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('Setup Wizard', () => {
  const mockCreateHousehold = vi.fn();
  const mockUpdateHousehold = vi.fn();

  beforeEach(() => {
    vi.restoreAllMocks();
    mockNavigate.mockReset();
    mockCreateHousehold.mockReset();
    mockUpdateHousehold.mockReset();

    vi.spyOn(HouseholdContextModule, 'useHousehold').mockReturnValue({
      households: [],
      loading: false,
      error: null,
      canAddHousehold: true,
      createHousehold: mockCreateHousehold,
      updateHousehold: mockUpdateHousehold,
    });
  });

  it('validates location step before advancing to step 2', () => {
    render(
      <MemoryRouter>
        <Setup />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/select a city/i);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Step 1 of 3/i);
  });

  it('debounces city search, renders accessible listbox, selects city, and submits household', async () => {
    const apiSpy = vi.spyOn(ApiModule, 'apiFetch').mockResolvedValue({
      data: [
        {
          name: 'Bengaluru',
          admin1: 'Karnataka',
          country: 'India',
          latitude: 12.9716,
          longitude: 77.5946,
          timezone: 'Asia/Kolkata',
        },
      ],
    });
    mockCreateHousehold.mockResolvedValue({ id: 'hh-123' });

    render(
      <MemoryRouter>
        <Setup />
      </MemoryRouter>,
    );

    const searchInput = screen.getByRole('combobox', { name: /Search your city/i });
    fireEvent.change(searchInput, { target: { value: 'Beng' } });

    // Wait for 350ms debounce + API resolution
    const option = await screen.findByRole('option');
    expect(apiSpy).toHaveBeenCalledWith('/geo/search?q=Beng');
    expect(option).toHaveTextContent(/Bengaluru/i);

    fireEvent.click(option);
    expect(screen.getByText(/Selected location:/i)).toBeInTheDocument();

    // Step 1 -> Step 2
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Step 2 of 3/i);
    expect(screen.getByRole('note')).toHaveTextContent(/never store medical records/i);

    // Step 2 -> Step 3
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Step 3 of 3/i);

    // Step 3 -> Review
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Review your household/i);

    // Submit
    fireEvent.click(screen.getByRole('button', { name: /Save & view today's air/i }));
    await waitFor(() => {
      expect(mockCreateHousehold).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard/hh-123/today', { replace: true });
    });
  });

  it('shows friendly error when city search fails', async () => {
    vi.spyOn(ApiModule, 'apiFetch').mockRejectedValue(new Error('Geocoding unavailable'));

    render(
      <MemoryRouter>
        <Setup />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Delhi' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/Geocoding unavailable/i);
  });

  it('supports edit mode (?edit=:id) and displays submit error if saving fails', async () => {
    vi.spyOn(HouseholdContextModule, 'useHousehold').mockReturnValue({
      households: [
        {
          id: 'hh-edit-1',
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
          home_type: 'apartment',
          has_air_purifier: false,
          preferred_language: 'en',
        },
      ],
      loading: false,
      error: null,
      canAddHousehold: true,
      createHousehold: mockCreateHousehold,
      updateHousehold: mockUpdateHousehold.mockRejectedValue(new Error('Update failed on server')),
    });

    render(
      <MemoryRouter initialEntries={['/setup?edit=hh-edit-1']}>
        <Setup />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/Bengaluru, India/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));
    fireEvent.click(screen.getByRole('button', { name: /^Next$/i }));

    fireEvent.click(screen.getByRole('button', { name: /Save changes/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/Update failed on server/i);
    expect(mockUpdateHousehold).toHaveBeenCalledWith('hh-edit-1', expect.any(Object));
  });
});

