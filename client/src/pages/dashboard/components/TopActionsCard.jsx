import { Link } from 'react-router-dom';
import { Card, Button } from '../../../components/ui';
import styles from '../Today.module.css';

/**
 * Preview card on Today showing up to 3 top actions from the household's daily plan.
 */
export default function TopActionsCard({ householdId, planPreview }) {
  return (
    <section aria-labelledby="top3-heading">
      <Card>
        <h2 id="top3-heading" className={styles.sectionTitle}>
          Top 3 actions today
        </h2>
        {planPreview ? (
          <>
            <ul className={styles.windowList}>
              {planPreview.top_3_keys.slice(0, 3).map((key) => {
                const allItems = [
                  ...(planPreview.routines || []),
                  ...(planPreview.indoor || []),
                  ...(planPreview.swaps || []),
                ];
                const matched = allItems.find((i) => i.key === key);
                return matched ? <li key={key}>{matched.title}</li> : null;
              })}
            </ul>
            <div className={styles.actionRow}>
              <Link to={`/dashboard/${householdId}/plan`}>
                <Button variant="primary" size="sm">
                  View full daily plan →
                </Button>
              </Link>
            </div>
          </>
        ) : (
          <>
            <p className={styles.mutedText}>
              Get your personalized daily routines, indoor air fixes, and low-emission swaps.
            </p>
            <div className={styles.actionRow}>
              <Link to={`/dashboard/${householdId}/plan`}>
                <Button variant="primary" size="sm">
                  Generate today&apos;s plan
                </Button>
              </Link>
            </div>
          </>
        )}
      </Card>
    </section>
  );
}

