import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { HouseholdProvider, useHousehold } from '../context/HouseholdContext';
import * as AuthContextModule from '../context/AuthContext';
import * as apiModule from '../lib/api';

function HouseholdConsumer({ onReady }) {
  const ctx = useHousehold();
  onReady?.(ctx);
  return (
    <div>
      <span data-testid="count">{ctx.households.length}</span>
      <span data-testid="can-add">{String(ctx.canAddHousehold)}</span>
      <span data-testid="error">{ctx.error || ''}</span>
    </div>
  );
}

describe('HouseholdContext', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('throws when useHousehold is called outside HouseholdProvider', () => {
    function BadConsumer() {
      useHousehold();
      return null;
    }
    expect(() => render(<BadConsumer />)).toThrow(
      'useHousehold must be used within a HouseholdProvider',
    );
  });

  it('clears households when logged out and handles fetch errors', async () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null,
      loading: false,
    });
    const apiSpy = vi.spyOn(apiModule, 'apiFetch');

    const { unmount } = render(
      <HouseholdProvider>
        <HouseholdConsumer />
      </HouseholdProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveTextContent('0');
    });
    expect(apiSpy).not.toHaveBeenCalled();
    unmount();

    AuthContextModule.useAuth.mockReturnValue({ user: { id: 'u1' }, loading: false });
    apiSpy.mockRejectedValueOnce(new Error('Backend unreachable'));

    render(
      <HouseholdProvider>
        <HouseholdConsumer />
      </HouseholdProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('error')).toHaveTextContent('Backend unreachable');
    });
  });

  it('loads households and supports create, update, delete, and MAX_HOUSEHOLDS limit', async () => {
    let latestCtx = null;
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: { id: 'u1' },
      loading: false,
    });

    const apiSpy = vi.spyOn(apiModule, 'apiFetch').mockImplementation(async (path, opts) => {
      if (path === '/households' && !opts) {
        return {
          data: [
            { id: 'h1', name: 'Home 1' },
            { id: 'h2', name: 'Home 2' },
          ],
        };
      }
      if (path === '/households' && opts?.method === 'POST') {
        return { data: { id: 'h3', name: 'Home 3' } };
      }
      if (path === '/households/h3' && opts?.method === 'PATCH') {
        return { data: { id: 'h3', name: 'Updated Home 3' } };
      }
      if (path === '/households/h3' && opts?.method === 'DELETE') {
        return { success: true };
      }
      return { data: null };
    });

    render(
      <HouseholdProvider>
        <HouseholdConsumer onReady={(c) => { latestCtx = c; }} />
      </HouseholdProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('count')).toHaveTextContent('2');
    });
    expect(screen.getByTestId('can-add')).toHaveTextContent('true');

    await act(async () => {
      await latestCtx.createHousehold({ name: 'Home 3' });
    });
    expect(screen.getByTestId('count')).toHaveTextContent('3');
    expect(screen.getByTestId('can-add')).toHaveTextContent('false');

    let updated;
    await act(async () => {
      updated = await latestCtx.updateHousehold('h3', { name: 'Updated Home 3' });
    });
    expect(updated.name).toBe('Updated Home 3');

    await act(async () => {
      await latestCtx.deleteHousehold('h3');
    });
    expect(screen.getByTestId('count')).toHaveTextContent('2');
    expect(screen.getByTestId('can-add')).toHaveTextContent('true');
    expect(apiSpy).toHaveBeenCalledTimes(4);
  });
});

