import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiFetch } from '../lib/api';
import { Skeleton } from '../components/ui';

/**
 * /dashboard redirector:
 * Fetches user's households, redirecting to their latest household's Today view,
 * or to /setup if no households exist yet.
 */
export default function DashboardRedirect() {
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    async function checkHouseholds() {
      try {
        const res = await apiFetch('/households');
        if (!isMounted) return;

        const households = res.data || [];
        if (households.length > 0) {
          navigate(`/dashboard/${households[0].id}/today`, { replace: true });
        } else {
          navigate('/setup', { replace: true });
        }
      } catch {
        if (!isMounted) return;
        navigate('/setup', { replace: true });
      }
    }

    checkHouseholds();

    return () => {
      isMounted = false;
    };
  }, [navigate]);

  return (
    <div
      style={{
        padding: 'var(--space-8)',
        maxWidth: '600px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-4)',
      }}
      aria-busy="true"
      aria-label="Finding your household"
    >
      <Skeleton variant="title" />
      <Skeleton variant="card" />
      <Skeleton variant="text" />
    </div>
  );
}
