import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { aggregateWeeklyImpact } from '@shared/impactAggregator';
import { apiFetch } from '../../lib/api';
import { Card, Button, Skeleton } from '../../components/ui';
import ImpactWeekStrip from './components/ImpactWeekStrip';
import ImpactSummaryCards from './components/ImpactSummaryCards';
import CompletedActionsList from './components/CompletedActionsList';
import styles from './Impact.module.css';

/**
 * Weekly impact dashboard summarizing completed actions, streaks, and catalog-based estimates.
 */
export default function Impact() {
  const { householdId } = useParams();
  const [actionsData, setActionsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadActions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch(`/households/${householdId}/actions?days=7`);
      setActionsData(res.data);
    } catch (err) {
      setError(err.message || 'Unable to load your weekly impact.');
    } finally {
      setLoading(false);
    }
  }, [householdId]);

  useEffect(() => {
    document.title = 'Your Weekly Impact — Saans';
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadActions();
    });
    return () => {
      active = false;
    };
  }, [loadActions]);

  if (loading) {
    return (
      <section aria-busy="true" aria-label="Loading weekly impact" className={styles.stack}>
        <Skeleton variant="title" />
        <Skeleton variant="card" height="140px" />
        <Skeleton variant="card" height="180px" />
      </section>
    );
  }

  if (error) {
    return (
      <section className={styles.stack} aria-labelledby="impact-heading">
        <h1 id="impact-heading">Your Weekly Impact</h1>
        <Card>
          <p className={styles.errorText} role="alert">
            {error}
          </p>
          <div className={styles.actionRow}>
            <Button variant="primary" size="sm" onClick={loadActions}>
              Retry
            </Button>
          </div>
        </Card>
      </section>
    );
  }

  const agg = aggregateWeeklyImpact(actionsData?.dates || {}, actionsData?.todayDate);

  if (agg.totalCompletions === 0) {
    return (
      <section className={styles.stack} aria-labelledby="impact-heading">
        <h1 id="impact-heading">Your Weekly Impact</h1>
        <Card className={styles.emptyCard}>
          <h2>Start small—every cleaner breath counts</h2>
          <p className={styles.mutedText}>
            You haven&apos;t marked any actions done in the last 7 days yet. Even one small step—like
            shifting a walk or running the kitchen exhaust—adds up over the week.
          </p>
          <div className={styles.actionRow}>
            <Link to={`/dashboard/${householdId}/plan`}>
              <Button variant="primary">Explore today&apos;s plan →</Button>
            </Link>
          </div>
        </Card>
      </section>
    );
  }

  return (
    <section className={styles.stack} aria-labelledby="impact-heading">
      <div className={styles.headerRow}>
        <div>
          <h1 id="impact-heading">Your Weekly Impact</h1>
          <p className={styles.mutedText}>Last 7 days of completed actions (estimated)</p>
        </div>
        <div className={styles.streakBadge} role="status">
          <span aria-hidden="true">🔥</span>
          <span>
            {agg.streakDays}-day streak · {agg.totalCompletions} completed
          </span>
        </div>
      </div>

      <ImpactWeekStrip days={agg.days} />

      <ImpactSummaryCards
        cost={agg.cost}
        healthGroups={agg.healthGroups}
        emissionsGroups={agg.emissionsGroups}
      />

      <Card>
        <details className={styles.assumptions}>
          <summary className={styles.assumptionsSummary}>How we estimate this</summary>
          <ul className={styles.assumptionsList}>
            {agg.assumptions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </details>
      </Card>

      <CompletedActionsList completedActions={agg.completedActions} />
    </section>
  );
}
