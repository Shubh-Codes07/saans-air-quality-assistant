import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useHousehold } from '../context/HouseholdContext';
import { Skeleton } from '../components/ui';

/**
 * /dashboard redirector:
 * Redirects to the user's latest household's Today view, or to /setup if none exist yet.
 */
export default function DashboardRedirect() {
  const navigate = useNavigate();
  const { households, loading, error } = useHousehold();

  useEffect(() => {
    if (loading) return;
    if (!error && households.length > 0) {
      navigate(`/dashboard/${households[0].id}/today`, { replace: true });
    } else {
      navigate('/setup', { replace: true });
    }
  }, [households, loading, error, navigate]);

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
