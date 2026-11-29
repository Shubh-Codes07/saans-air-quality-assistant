import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import AppShell from '../components/layout/AppShell/AppShell';
import * as AuthContextModule from '../context/AuthContext';
import * as HouseholdContextModule from '../context/HouseholdContext';

const HH_1 = '11111111-1111-4111-8111-111111111111';
const HH_2 = '22222222-2222-4222-8222-222222222222';
const HH_3 = '33333333-3333-4333-8333-333333333333';

describe('AppShell Household Switcher', () => {
  it('switches household route when another household is selected and shows 3-household cap note', () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: { id: 'u1', email: 'family@saans.app' },
      isGuest: false,
      signOut: vi.fn(),
    });
    vi.spyOn(HouseholdContextModule, 'useHousehold').mockReturnValue({
      households: [
        { id: HH_1, city_name: 'Delhi', country: 'India' },
        { id: HH_2, city_name: 'Bengaluru', country: 'India' },
        { id: HH_3, city_name: 'Mumbai', country: 'India' },
      ],
      loading: false,
      error: null,
      canAddHousehold: false,
      refreshHouseholds: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={[`/dashboard/${HH_1}/today`]}>
        <Routes>
          <Route path="/dashboard/:householdId" element={<AppShell />}>
            <Route path="today" element={<div>Today View</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getAllByText(/Max 3 households reached/i).length).toBeGreaterThanOrEqual(1);

    const switcher = screen.getAllByLabelText(/Select household/i)[0];
    fireEvent.change(switcher, { target: { value: HH_2 } });
    expect(switcher.value).toBe(HH_2);
  });
});

