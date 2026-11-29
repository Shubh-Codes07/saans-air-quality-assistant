import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useHouseholdPlan } from '../hooks/useHouseholdPlan';
import * as apiModule from '../lib/api';

const VALID_ID = '550e8400-e29b-41d4-a716-446655440000';

describe('useHouseholdPlan', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('skips fetching when householdId is not a valid UUID', async () => {
    const apiSpy = vi.spyOn(apiModule, 'apiFetch');
    const { result } = renderHook(() => useHouseholdPlan('invalid-id'));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
    expect(apiSpy).not.toHaveBeenCalled();
    expect(result.current.plan).toBeNull();
  });

  it('auto-generates plan on 404 when autoGenerate is true and returns null when false', async () => {
    const apiSpy = vi.spyOn(apiModule, 'apiFetch').mockImplementation(async (path, opts) => {
      if (path.includes('/actions')) return { data: { today: ['a1'] } };
      if (path.includes('/plan?') && !opts) {
        const err = new Error('Not found');
        err.status = 404;
        throw err;
      }
      if (path.endsWith('/plan') && opts?.method === 'POST') {
        return { data: { id: 'p1', summary: 'Generated' } };
      }
      return { data: null };
    });

    const { result } = renderHook(() => useHouseholdPlan(VALID_ID, { autoGenerate: true }));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
    expect(result.current.plan).toEqual({ id: 'p1', summary: 'Generated' });
    expect(result.current.completedToday).toEqual(['a1']);

    apiSpy.mockClear();
    const { result: noAuto } = renderHook(() => useHouseholdPlan(VALID_ID, { autoGenerate: false }));

    await waitFor(() => {
      expect(noAuto.current.loading).toBe(false);
    });
    expect(noAuto.current.plan).toBeNull();
    expect(apiSpy).not.toHaveBeenCalledWith(expect.stringMatching(/\/plan$/), expect.anything());
  });

  it('supports regenerate and optimistic toggleAction with rollback on failure', async () => {
    const apiSpy = vi.spyOn(apiModule, 'apiFetch').mockImplementation(async (path, opts) => {
      if (path.includes('/actions?days=7')) return { data: { today: [] } };
      if (path.includes('/plan?')) return { data: { id: 'p1', summary: 'Initial' } };
      if (path.endsWith('/plan') && opts?.method === 'POST') {
        return { data: { id: 'p2', summary: 'Regenerated' } };
      }
      if (path.endsWith('/actions') && opts?.method === 'POST') {
        return { success: true };
      }
      if (path.includes('/actions/a1') && opts?.method === 'DELETE') {
        throw new Error('Failed to undo');
      }
      return { data: null };
    });

    const { result } = renderHook(() => useHouseholdPlan(VALID_ID));

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    await act(async () => {
      await result.current.regenerate();
    });
    expect(result.current.plan.summary).toBe('Regenerated');
    expect(apiSpy).toHaveBeenCalledWith(`/households/${VALID_ID}/plan`, {
      method: 'POST',
      body: JSON.stringify({ language: 'en', force: true }),
    });

    await act(async () => {
      await result.current.toggleAction('a1');
    });
    expect(result.current.completedToday).toEqual(['a1']);
    expect(result.current.actionError).toBe('');

    // Uncheck fails -> rolls back to ['a1'] and sets actionError
    await act(async () => {
      await result.current.toggleAction('a1');
    });
    expect(result.current.completedToday).toEqual(['a1']);
    expect(result.current.actionError).toBe('Failed to undo');
  });
});

