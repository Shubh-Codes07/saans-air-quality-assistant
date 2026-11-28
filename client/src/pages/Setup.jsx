import { Link } from 'react-router-dom';
import { Card, Button } from '../components/ui';

export default function Setup() {
  return (
    <main
      id="main-content"
      style={{
        maxWidth: '720px',
        margin: '0 auto',
        padding: 'var(--space-8) var(--space-4)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-6)',
      }}
    >
      <h1>Household Setup</h1>
      <Card>
        <p style={{ color: 'var(--color-text-muted)', marginBottom: 'var(--space-4)' }}>
          Configure your city, commute mode, cooking fuel, and household sensitivities to
          generate your personalized air quality plan.
        </p>
        <Link to="/dashboard/demo/today">
          <Button variant="primary">Preview Dashboard Shell →</Button>
        </Link>
      </Card>
    </main>
  );
}

