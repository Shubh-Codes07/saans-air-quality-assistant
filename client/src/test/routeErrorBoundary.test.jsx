import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import RouteErrorBoundary from '../components/RouteErrorBoundary/RouteErrorBoundary';

function ThrowingComponent() {
  throw new Error('Failed to fetch dynamically imported module: /assets/Today-123.js');
}

describe('RouteErrorBoundary', () => {
  it('renders friendly error message with single h1, Reload page, Go home, and no stack trace', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const router = createMemoryRouter(
      [
        {
          errorElement: <RouteErrorBoundary />,
          children: [{ path: '/broken', element: <ThrowingComponent /> }],
        },
      ],
      { initialEntries: ['/broken'] },
    );

    render(<RouterProvider router={router} />);

    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent('Something went wrong');

    expect(screen.getByRole('button', { name: /Reload page/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Go home/i })).toHaveAttribute('href', '/');
    expect(screen.queryByText(/Failed to fetch dynamically imported module/i)).not.toBeInTheDocument();
  });

  it('renders Page not found for 404 routes', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    const router = createMemoryRouter(
      [
        {
          errorElement: <RouteErrorBoundary />,
          children: [{ path: '/', element: <div>Home</div> }],
        },
      ],
      { initialEntries: ['/does-not-exist'] },
    );

    render(<RouterProvider router={router} />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Page not found');
    expect(screen.getByRole('link', { name: /Go home/i })).toHaveAttribute('href', '/');
  });
});

