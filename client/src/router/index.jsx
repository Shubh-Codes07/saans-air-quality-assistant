import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import Skeleton from '../components/ui/Skeleton/Skeleton';
import ProtectedRoute from '../components/auth/ProtectedRoute';
import RouteErrorBoundary from '../components/RouteErrorBoundary/RouteErrorBoundary';

/* Lazy-loaded pages */
const Landing = lazy(() => import('../pages/Landing'));
const Login = lazy(() => import('../pages/Login'));
const Setup = lazy(() => import('../pages/Setup'));
const DashboardRedirect = lazy(() => import('../pages/DashboardRedirect'));
const CommunityShare = lazy(() => import('../pages/CommunityShare'));

/* Dashboard shell */
const AppShell = lazy(() => import('../components/layout/AppShell/AppShell'));

/* Dashboard child pages */
const Today = lazy(() => import('../pages/dashboard/Today'));
const Plan = lazy(() => import('../pages/dashboard/Plan'));
const Indoor = lazy(() => import('../pages/dashboard/Indoor'));
const Swaps = lazy(() => import('../pages/dashboard/Swaps'));
const Impact = lazy(() => import('../pages/dashboard/Impact'));

/** Fallback shown while a lazy route loads. */
function RouteFallback() {
  return (
    <div
      style={{
        padding: '2rem',
        maxWidth: '800px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
      }}
      aria-busy="true"
      aria-label="Loading page content"
    >
      <Skeleton variant="title" />
      <Skeleton variant="card" />
      <Skeleton variant="text" />
      <Skeleton variant="text" />
    </div>
  );
}

/** Wrap an element in Suspense with the route fallback. */
function withSuspense(Component) {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Component />
    </Suspense>
  );
}

const router = createBrowserRouter([
  {
    errorElement: <RouteErrorBoundary />,
    children: [
      { path: '/', element: withSuspense(Landing) },
      { path: '/login', element: withSuspense(Login) },
      {
        path: '/setup',
        element: <ProtectedRoute>{withSuspense(Setup)}</ProtectedRoute>,
      },
      {
        path: '/dashboard',
        element: <ProtectedRoute>{withSuspense(DashboardRedirect)}</ProtectedRoute>,
      },
      {
        path: '/dashboard/:householdId',
        element: <ProtectedRoute>{withSuspense(AppShell)}</ProtectedRoute>,
        children: [
          { index: true, element: <Navigate to="today" replace /> },
          { path: 'today', element: withSuspense(Today) },
          { path: 'plan', element: withSuspense(Plan) },
          { path: 'indoor', element: withSuspense(Indoor) },
          { path: 'swaps', element: withSuspense(Swaps) },
          { path: 'impact', element: withSuspense(Impact) },
        ],
      },
      { path: '/c/:shareToken', element: withSuspense(CommunityShare) },
    ],
  },
]);

export default router;
