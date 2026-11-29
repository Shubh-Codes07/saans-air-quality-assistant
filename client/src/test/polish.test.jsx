import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import HeroAirScene from '../components/HeroAirScene/HeroAirScene';
import SlowServerNotice from '../components/SlowServerNotice/SlowServerNotice';
import { useSlowLoading } from '../hooks/useSlowLoading';
import Landing from '../pages/Landing';
import * as AuthContextModule from '../context/AuthContext';
import * as ApiModule from '../lib/api';

function SlowHarness({ loading }) {
  const isSlow = useSlowLoading(loading);
  return <SlowServerNotice show={isSlow} />;
}

function mockMatchMedia(reducedMotion = false) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query) => ({
      matches: query.includes('prefers-reduced-motion') ? reducedMotion : false,
      media: query,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe('HeroAirScene, SlowServerNotice & Landing Warm-up', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    sessionStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders HeroAirScene with aria-hidden SVG, accessible example card, and no aria-live', () => {
    mockMatchMedia(false);
    const { container } = render(<HeroAirScene />);

    const region = screen.getByRole('region', { name: /Illustration: example air quality levels/i });
    expect(region).toBeInTheDocument();
    expect(region).not.toHaveAttribute('aria-live');
    expect(screen.getByText(/Illustration: example values/i)).toBeInTheDocument();

    const decorativeSvg = container.querySelector('svg');
    expect(decorativeSvg?.parentElement).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders static scene without cycling when prefers-reduced-motion is enabled', () => {
    vi.useFakeTimers();
    mockMatchMedia(true);

    const { container } = render(<HeroAirScene />);
    const wrapper = container.firstChild;
    expect(wrapper).toHaveAttribute('data-reduced-motion', 'true');
    expect(screen.getByText('Good')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(6000);
    });

    expect(screen.getByText('Good')).toBeInTheDocument();
  });

  it('shows slow-server notice after 4 seconds and hides it when loading completes', () => {
    vi.useFakeTimers();
    const { rerender } = render(<SlowHarness loading />);

    act(() => {
      vi.advanceTimersByTime(3900);
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.getByRole('status')).toHaveTextContent(
      /Waking up the server\. The first load can take up to a minute\./i,
    );

    rerender(<SlowHarness loading={false} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('fires warm-up /health ping once per session on Landing mount and ignores errors', () => {
    mockMatchMedia(false);
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null,
      loading: false,
      signInAsGuest: vi.fn(),
    });
    const apiSpy = vi
      .spyOn(ApiModule, 'apiFetch')
      .mockRejectedValue(new Error('Cold start timeout'));

    const { unmount } = render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>,
    );
    expect(apiSpy).toHaveBeenCalledWith('/health');
    expect(apiSpy).toHaveBeenCalledTimes(1);

    unmount();
    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>,
    );
    expect(apiSpy).toHaveBeenCalledTimes(1);
  });
});

