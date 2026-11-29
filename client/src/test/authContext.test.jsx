import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { AuthProvider, useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

function AuthConsumer({ onReady }) {
  const auth = useAuth();
  onReady?.(auth);
  return (
    <div>
      <span data-testid="loading">{String(auth.loading)}</span>
      <span data-testid="user-id">{auth.user?.id || 'none'}</span>
      <span data-testid="is-guest">{String(auth.isGuest)}</span>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('throws when useAuth is called outside AuthProvider', () => {
    function BadConsumer() {
      useAuth();
      return null;
    }
    expect(() => render(<BadConsumer />)).toThrow('useAuth must be used within an AuthProvider');
  });

  it('loads initial session, updates on auth state change, and computes isGuest', async () => {
    let authChangeHandler = null;
    const unsubscribe = vi.fn();

    vi.spyOn(supabase.auth, 'getSession').mockResolvedValue({
      data: { session: { user: { id: 'u1', is_anonymous: false } } },
    });
    vi.spyOn(supabase.auth, 'onAuthStateChange').mockImplementation((cb) => {
      authChangeHandler = cb;
      return { data: { subscription: { unsubscribe } } };
    });

    const { unmount } = render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });
    expect(screen.getByTestId('user-id')).toHaveTextContent('u1');
    expect(screen.getByTestId('is-guest')).toHaveTextContent('false');

    act(() => {
      authChangeHandler('SIGNED_IN', { user: { id: 'guest-1', is_anonymous: true } });
    });

    expect(screen.getByTestId('user-id')).toHaveTextContent('guest-1');
    expect(screen.getByTestId('is-guest')).toHaveTextContent('true');

    unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  it('supports signIn, signInAsGuest (success and errors), and signOut', async () => {
    let latestAuth = null;
    vi.spyOn(supabase.auth, 'getSession').mockResolvedValue({ data: { session: null } });
    vi.spyOn(supabase.auth, 'onAuthStateChange').mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    });

    const otpSpy = vi.spyOn(supabase.auth, 'signInWithOtp').mockResolvedValue({ error: null });
    const anonSpy = vi.spyOn(supabase.auth, 'signInAnonymously').mockResolvedValue({
      data: { session: { access_token: 'tok' }, user: { id: 'g1', is_anonymous: true } },
      error: null,
    });
    const signOutSpy = vi.spyOn(supabase.auth, 'signOut').mockResolvedValue({ error: null });

    render(
      <AuthProvider>
        <AuthConsumer onReady={(a) => { latestAuth = a; }} />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('false');
    });

    await act(async () => {
      await latestAuth.signIn('a@b.com');
    });
    expect(otpSpy).toHaveBeenCalledWith({
      email: 'a@b.com',
      options: { emailRedirectTo: `${window.location.origin}/dashboard` },
    });

    await act(async () => {
      await latestAuth.signInAsGuest();
    });
    expect(anonSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('user-id')).toHaveTextContent('g1');

    await act(async () => {
      await latestAuth.signOut();
    });
    expect(signOutSpy).toHaveBeenCalledTimes(1);

    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    anonSpy.mockResolvedValueOnce({ data: null, error: new Error('Anonymous sign-ins are disabled') });
    await expect(latestAuth.signInAsGuest()).rejects.toThrow(/not enabled/i);

    anonSpy.mockResolvedValueOnce({ data: null, error: new Error('Network failure') });
    await expect(latestAuth.signInAsGuest()).rejects.toThrow(/Unable to start guest session/i);

    otpSpy.mockResolvedValueOnce({ error: new Error('OTP failed') });
    await expect(latestAuth.signIn('a@b.com')).rejects.toThrow('OTP failed');

    signOutSpy.mockResolvedValueOnce({ error: new Error('Sign out failed') });
    await expect(latestAuth.signOut()).rejects.toThrow('Sign out failed');
    errSpy.mockRestore();
  });
});

