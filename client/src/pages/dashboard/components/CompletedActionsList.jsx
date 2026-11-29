import { Card } from '../../../components/ui';
import styles from '../Impact.module.css';

/**
 * List of actions completed during the 7-day window and their completion counts.
 */
export default function CompletedActionsList({ completedActions }) {
  return (
    <Card>
      <h2 className={styles.sectionTitle}>Completed this week</h2>
      <ul className={styles.completedList}>
        {completedActions.map((act) => (
          <li key={act.key} className={styles.completedItem}>
            <span>{act.title_en}</span>
            <span className={styles.countPill}>
              {act.count} {act.count === 1 ? 'day' : 'days'}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

