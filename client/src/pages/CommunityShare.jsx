import { useParams, Link } from 'react-router-dom';
import { Card } from '../components/ui';

export default function CommunityShare() {
  const { shareToken } = useParams();

  return (
    <main
      id="main-content"
      style={{
        maxWidth: '760px',
        margin: '0 auto',
        padding: 'var(--space-8) var(--space-4)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-6)',
      }}
    >
      <header>
        <Link to="/" style={{ fontSize: 'var(--text-sm)', fontWeight: 'var(--weight-semibold)' }}>
          ← Saans Home
        </Link>
        <h1 style={{ marginTop: 'var(--space-3)' }}>Community Air Plan</h1>
      </header>
      <Card>
        <p style={{ color: 'var(--color-text-muted)' }}>
          Public community air quality view for share token <code>{shareToken}</code> will be
          available here.
        </p>
      </Card>
    </main>
  );
}

