import { Card } from '../../components/ui';

export default function Swaps() {
  return (
    <section aria-labelledby="swaps-heading">
      <h1 id="swaps-heading" style={{ marginBottom: 'var(--space-4)' }}>
        Sustainable Alternatives &amp; Swaps
      </h1>
      <Card>
        <p style={{ color: 'var(--color-text-muted)' }}>
          Realistic commute and fuel alternatives with estimated cost and emissions impact will
          appear here.
        </p>
      </Card>
    </section>
  );
}

