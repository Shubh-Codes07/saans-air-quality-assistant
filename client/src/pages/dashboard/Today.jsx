import { Card } from '../../components/ui';

export default function Today() {
  return (
    <section aria-labelledby="today-heading">
      <h1 id="today-heading" style={{ marginBottom: 'var(--space-4)' }}>
        Today&apos;s Air &amp; Safe Windows
      </h1>
      <Card>
        <p style={{ color: 'var(--color-text-muted)' }}>
          Live air quality summary, safe vs. avoid time windows, and immediate protective actions
          will appear here.
        </p>
      </Card>
    </section>
  );
}

