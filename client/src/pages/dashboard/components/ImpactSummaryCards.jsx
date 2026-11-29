import { Card } from '../../../components/ui';
import styles from '../Impact.module.css';

/**
 * Summary cards showing estimated weekly cost, health exposure, and emissions impact.
 */
export default function ImpactSummaryCards({ cost, healthGroups, emissionsGroups }) {
  return (
    <section aria-labelledby="add-up-heading">
      <h2 id="add-up-heading" className={styles.sectionTitle}>
        What your choices add up to
      </h2>
      <div className={styles.impactGrid}>
        <Card className={styles.impactCard}>
          <span className={styles.chipLabel}>Cost (estimated)</span>
          {cost.savedMax > 0 ? (
            <p className={styles.impactHeadline}>
              About ₹{cost.savedMin} to ₹{cost.savedMax} saved per week, estimated
            </p>
          ) : (
            <p className={styles.impactHeadline}>Mostly free actions this week (estimated)</p>
          )}
          {cost.spentMax > 0 && (
            <p className={styles.mutedText}>
              Optional low-cost gear/upkeep: est. ₹{cost.spentMin} to ₹{cost.spentMax}/week
            </p>
          )}
        </Card>

        <Card className={styles.impactCard}>
          <span className={styles.chipLabel}>Health exposure reduction (estimated)</span>
          <ul className={styles.groupList}>
            {healthGroups.high.length > 0 && (
              <li>
                <strong>High impact ({healthGroups.high.length}):</strong>{' '}
                {healthGroups.high.join(', ')}
              </li>
            )}
            {healthGroups.moderate.length > 0 && (
              <li>
                <strong>Moderate impact ({healthGroups.moderate.length}):</strong>{' '}
                {healthGroups.moderate.join(', ')}
              </li>
            )}
            {healthGroups.low.length > 0 && (
              <li>
                <strong>Supporting habits ({healthGroups.low.length}):</strong>{' '}
                {healthGroups.low.join(', ')}
              </li>
            )}
          </ul>
        </Card>

        <Card className={styles.impactCard}>
          <span className={styles.chipLabel}>Emissions (estimated)</span>
          <ul className={styles.groupList}>
            {emissionsGroups.high.length > 0 && (
              <li>
                <strong>High reduction ({emissionsGroups.high.length}):</strong>{' '}
                {emissionsGroups.high.join(', ')}
              </li>
            )}
            {emissionsGroups.moderate.length > 0 && (
              <li>
                <strong>Moderate reduction ({emissionsGroups.moderate.length}):</strong>{' '}
                {emissionsGroups.moderate.join(', ')}
              </li>
            )}
            {emissionsGroups.low.length > 0 && (
              <li>
                <strong>Low reduction ({emissionsGroups.low.length}):</strong>{' '}
                {emissionsGroups.low.join(', ')}
              </li>
            )}
            {emissionsGroups.none.length > 0 && (
              <li>
                <strong>Exposure-only ({emissionsGroups.none.length}):</strong> protective habits
                with zero added emissions
              </li>
            )}
          </ul>
        </Card>
      </div>
    </section>
  );
}

