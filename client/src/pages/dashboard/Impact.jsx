import { Card } from '../../components/ui';

export default function Impact() {
  return (
    <section aria-labelledby="impact-heading">
      <h1 id="impact-heading" style={{ marginBottom: 'var(--space-4)' }}>
        Your Health, Cost &amp; Emissions Impact
      </h1>
      <Card>
        <p style={{ color: 'var(--color-text-muted)' }}>
          Estimated health protection, ₹ savings ranges, and emissions reductions from your
          completed actions will appear here.
        </p>
      </Card>
    </section>
  );
}

