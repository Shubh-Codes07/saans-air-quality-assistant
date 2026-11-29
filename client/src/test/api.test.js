import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiFetch } from '../lib/api';
import { supabase } from '../lib/supabase';

describe('apiFetch', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('attaches Bearer token from Supabase session and parses JSON response', async () => {
    vi.spyOn(supabase.auth, 'getSession').mockResolvedValue({
      data: { session: { access_token: 'jwt-token-123' } },
    });

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ success: true, data: { ok: true } }),
    });

    const res = await apiFetch('/households');
    expect(res).toEqual({ success: true, data: { ok: true } });
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringContaining('/households'),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer jwt-token-123',
        }),
      }),
    );
  });

  it('throws structured error from JSON error body', async () => {
    vi.spyOn(supabase.auth, 'getSession').mockResolvedValue({
      data: { session: null },
    });

    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 404,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => ({ error: { message: 'Household not found' } }),
    });

    await expect(apiFetch('/households/123')).rejects.toMatchObject({
      message: 'Household not found',
      status: 404,
    });
  });

  it('handles non-JSON text responses on success and error', async () => {
    vi.spyOn(supabase.auth, 'getSession').mockResolvedValue({
      data: { session: null },
    });

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'text/plain' }),
        text: async () => 'pong',
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 502,
        headers: new Headers({ 'content-type': 'text/plain' }),
        text: async () => 'Bad Gateway',
      });

    expect(await apiFetch('/health')).toBe('pong');
    await expect(apiFetch('/health')).rejects.toMatchObject({
      message: 'Bad Gateway',
      status: 502,
    });
  });
});

