import { Card } from '../../components/ui';
import styles from '../CommunityShare.module.css';

/**
 * Displays curated neighbour-friendly community actions with estimated health and emissions impact.
 */
export default function CommunityActions({ actions }) {
  return (
    <section aria-labelledby="neighbours-heading">
      <h2 id="neighbours-heading" className={styles.sectionTitle}>
        What neighbours can do today
      </h2>
      <div className={styles.actionsList}>
        {(actions || []).map((act) => (
          <Card key={act.key} className={styles.actionCard}>
            <h3 className={styles.actionTitle}>{act.title}</h3>
            <p>{act.action}</p>
            <p className={styles.mutedText}>
              <strong>Why it helps:</strong> {act.why_it_helps}
            </p>
            <div className={styles.impactRow}>
              <span className={styles.impactPill}>
                Health (est.): {act.impact?.health?.summary_en}
              </span>
              <span className={styles.impactPill}>
                Emissions (est.): {act.impact?.emissions?.summary_en}
              </span>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}

