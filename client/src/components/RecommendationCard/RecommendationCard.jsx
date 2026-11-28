import { Card, Button } from '../ui';
import styles from './RecommendationCard.module.css';

const EFFORT_LABELS = {
  free: 'Free',
  low: 'Low cost',
  medium: 'Medium effort',
};

const PERIOD_LABELS = {
  day: 'day',
  month: 'month',
  one_time: 'one-time',
};

function formatCostChip(cost) {
  if (!cost || cost.kind === 'free' || (cost.min === 0 && cost.max === 0)) {
    return 'Est. ₹0 (Free)';
  }
  const period = PERIOD_LABELS[cost.period] || cost.period;
  const range =
    cost.min === cost.max ? `₹${cost.min}` : `₹${cost.min}–₹${cost.max}`;
  if (cost.kind === 'saves') {
    return `Est. saves ${range}/${period}`;
  }
  return `Est. ${range}/${period}`;
}

/**
 * Displays a single Saans recommendation with effort badge, why-it-helps,
 * grounded Health/Cost/Emissions impact chips, keyboard-accessible Assumptions
 * disclosure, and an optimistic Mark-as-done toggle.
 */
export default function RecommendationCard({ item, isDone = false, onToggleDone }) {
  const health = item.impact?.health;
  const cost = item.impact?.cost_inr;
  const emissions = item.impact?.emissions;
  const assumptions = item.impact?.assumptions || [];

  return (
    <Card className={`${styles.card} ${isDone ? styles['card--done'] : ''}`}>
      <div className={styles.header}>
        <h2 className={styles.title}>{item.title}</h2>
        <span className={styles.effortBadge}>{EFFORT_LABELS[item.effort] || item.effort}</span>
      </div>

      <p className={styles.actionText}>{item.action}</p>

      {item.when_text && (
        <p className={styles.whenLine}>
          <strong>When:</strong> {item.when_text}
        </p>
      )}

      <div className={styles.whyBox}>
        <strong className={styles.whyLabel}>Why it helps:</strong>{' '}
        <span>{item.why_it_helps}</span>
      </div>

      {item.personal_note && <p className={styles.personalNote}>{item.personal_note}</p>}

      <div className={styles.impactGrid} aria-label="Estimated impact">
        <div className={styles.impactChip}>
          <span className={styles.chipLabel}>Health (est.)</span>
          <span className={styles.chipValue}>{health?.summary_en || health?.level}</span>
        </div>

        <div className={styles.impactChip}>
          <span className={styles.chipLabel}>Cost (est.)</span>
          <span className={styles.chipValue}>{formatCostChip(cost)}</span>
        </div>

        <div className={styles.impactChip}>
          <span className={styles.chipLabel}>Emissions (est.)</span>
          <span className={styles.chipValue}>{emissions?.summary_en || emissions?.level}</span>
        </div>
      </div>

      <div className={styles.footer}>
        {assumptions.length > 0 ? (
          <details className={styles.assumptions}>
            <summary className={styles.assumptionsSummary}>Assumptions</summary>
            <ul className={styles.assumptionsList}>
              {assumptions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          </details>
        ) : (
          <span />
        )}

        <Button
          type="button"
          variant={isDone ? 'primary' : 'outline'}
          size="sm"
          aria-pressed={isDone}
          onClick={() => onToggleDone?.(item.key)}
        >
          {isDone ? '✓ Done today' : 'Mark as done'}
        </Button>
      </div>
    </Card>
  );
}

