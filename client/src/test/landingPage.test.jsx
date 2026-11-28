import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Landing from '../pages/Landing';
import * as AuthContextModule from '../context/AuthContext';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('Saans Landing Page', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockNavigate.mockReset();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  });

  it('renders the Saans headline, Try the demo CTAs, and Sign in link when logged out', () => {
    const mockSignInGuest = vi.fn().mockResolvedValue({ user: { is_anonymous: true } });
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null,
      session: null,
      loading: false,
      signInAsGuest: mockSignInGuest,
    });

    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>,
    );

    const heading = screen.getByRole('heading', {
      level: 1,
      name: /Breathe easier, one smart choice at a time\./i,
    });
    expect(heading).toBeInTheDocument();

    const demoButtons = screen.getAllByRole('button', { name: /^Try the demo$/i });
    expect(demoButtons.length).toBeGreaterThanOrEqual(1);

    const signInLinks = screen.getAllByRole('link', { name: /^Sign in$/i });
    expect(signInLinks.length).toBeGreaterThanOrEqual(1);
    expect(signInLinks[0]).toHaveAttribute('href', '/login');
  });

  it('calls signInAsGuest and navigates to /dashboard when "Try the demo" is clicked', async () => {
    const mockSignInGuest = vi.fn().mockResolvedValue({
      session: { access_token: 'demo-token' },
    });
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null,
      session: null,
      loading: false,
      signInAsGuest: mockSignInGuest,
    });

    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>,
    );

    const demoButtons = screen.getAllByRole('button', { name: /^Try the demo$/i });
    fireEvent.click(demoButtons[0]);

    await waitFor(() => {
      expect(mockSignInGuest).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith('/dashboard');
    });
  });

  it('shows dashboard link when user is already signed in', () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: { id: 'usr-1', email: 'family@saans.app' },
      session: { access_token: 'valid-token' },
      loading: false,
    });

    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>,
    );

    const dashboardLink = screen.getByRole('link', { name: /Go to dashboard/i });
    expect(dashboardLink).toBeInTheDocument();
    expect(dashboardLink).toHaveAttribute('href', '/dashboard');
  });

  it('renders 3-step how-it-works and health safety note', () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null,
      session: null,
      loading: false,
    });

    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: /How Saans works in 3 steps/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Health & Safety Note/i })).toBeInTheDocument();
    expect(screen.getByText(/not medical advice/i)).toBeInTheDocument();
  });
});
