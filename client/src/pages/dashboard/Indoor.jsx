import { Card } from '../../components/ui';

export default function Indoor() {
  return (
    <section aria-labelledby="indoor-heading">
      <h1 id="indoor-heading" style={{ marginBottom: 'var(--space-4)' }}>
        Indoor Air Quality Hacks
      </h1>
      <Card>
        <p style={{ color: 'var(--color-text-muted)' }}>
          Ventilation timing, cooking and heating adjustments, and low-cost indoor fixes will
          appear here.
        </p>
      </Card>
    </section>
  );
}

