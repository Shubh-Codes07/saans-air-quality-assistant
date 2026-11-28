import { Card } from '../../components/ui';

export default function Plan() {
  return (
    <section aria-labelledby="plan-heading">
      <h1 id="plan-heading" style={{ marginBottom: 'var(--space-4)' }}>
        Low-Emission Daily Plan
      </h1>
      <Card>
        <p style={{ color: 'var(--color-text-muted)' }}>
          Your personalized schedule for commuting, exercise, and children&apos;s outdoor time
          will appear here.
        </p>
      </Card>
    </section>
  );
}

