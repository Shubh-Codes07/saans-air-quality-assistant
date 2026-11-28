import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { aggregateWeeklyImpact } from '@shared/impactAggregator';
import { apiFetch } from '../../lib/api';
import { Card, Button, Skeleton, VisuallyHidden } from '../../components/ui';
import styles from './Impact.module.css';

function formatShortDay(isoDate) {
  const ms = Date.parse(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(ms)) return isoDate;
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(ms));
}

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

  const { cost, healthGroups, emissionsGroups } = agg;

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

      {/* 7-day strip */}
      <Card>
        <h2 className={styles.sectionTitle}>Last 7 days</h2>
        <div className={styles.dayStrip} role="list" aria-label="Actions completed per day">
          {agg.days.map((day) => (
            <div
              key={day.date}
              role="listitem"
              className={`${styles.dayCell} ${day.count > 0 ? styles['dayCell--active'] : ''}`}
            >
              <span className={styles.dayLabel}>{formatShortDay(day.date)}</span>
              <span className={styles.dayCount}>{day.count} done</span>
            </div>
          ))}
        </div>

        <VisuallyHidden as="div">
          <table>
            <caption>Actions completed over the last 7 days</caption>
            <thead>
              <tr>
                <th>Date</th>
                <th>Actions completed</th>
              </tr>
            </thead>
            <tbody>
              {agg.days.map((day) => (
                <tr key={day.date}>
                  <td>{day.date}</td>
                  <td>{day.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </VisuallyHidden>
      </Card>

      {/* What your choices add up to */}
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

      {/* How we estimate this */}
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

      {/* Completed actions list */}
      <Card>
        <h2 className={styles.sectionTitle}>Completed this week</h2>
        <ul className={styles.completedList}>
          {agg.completedActions.map((act) => (
            <li key={act.key} className={styles.completedItem}>
              <span>{act.title_en}</span>
              <span className={styles.countPill}>
                {act.count} {act.count === 1 ? 'day' : 'days'}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}
