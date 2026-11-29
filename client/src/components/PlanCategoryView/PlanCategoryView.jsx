import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useHouseholdPlan } from '../../hooks/useHouseholdPlan';
import { useHousehold } from '../../context/HouseholdContext';
import { useSlowLoading } from '../../hooks/useSlowLoading';
import { formatFetchedAt } from '../../lib/dateFormat';
import RecommendationCard from '../RecommendationCard/RecommendationCard';
import SlowServerNotice from '../SlowServerNotice/SlowServerNotice';
import { Button, Card, Select, Skeleton } from '../ui';
import styles from './PlanCategoryView.module.css';

const LANGUAGE_OPTIONS = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी (Hindi)' },
  { value: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
];

/**
 * Shared view for Plan (routines), Indoor, and Swaps pages.
 */
export default function PlanCategoryView({
  category,
  pageTitle,
  pageSubtitle,
  showHeadline = false,
}) {
  const { householdId } = useParams();
  const { households } = useHousehold();
  const activeHousehold = households.find((h) => h.id === householdId);
  const initialLanguage = activeHousehold?.preferred_language || 'en';

  const {
    plan,
    completedToday,
    loading,
    generating,
    error,
    actionError,
    language,
    setLanguage,
    regenerate,
    retry,
    toggleAction,
  } = useHouseholdPlan(householdId, { autoGenerate: true, initialLanguage });
  const isPlanSlow = useSlowLoading(loading || generating);

  useEffect(() => {
    document.title = `${pageTitle} — Saans`;
  }, [pageTitle]);

  const items = plan?.[category] || [];

  return (
    <section className={styles.stack} aria-labelledby="plan-category-heading">
      <div className={styles.headerRow}>
        <div>
          <h1 id="plan-category-heading">{pageTitle}</h1>
          {pageSubtitle && <p className={styles.subtitle}>{pageSubtitle}</p>}
        </div>

        <div className={styles.controls}>
          <Select
            id="plan-language-select"
            label="Plan language"
            options={LANGUAGE_OPTIONS}
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            disabled={loading || generating}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={regenerate}
            disabled={loading || generating}
          >
            {generating ? 'Refreshing...' : 'Regenerate'}
          </Button>
        </div>
      </div>

      {/* Live region announcement */}
      <div className="visually-hidden" role="status" aria-live="polite">
        {!loading && !generating && plan ? 'Your personalized air quality plan is ready.' : ''}
      </div>

      {(loading || generating) && (
        <div aria-busy="true" aria-label="Preparing your plan" className={styles.stack}>
          <p className={styles.preparingText} role="status">
            Preparing your plan...
          </p>
          <SlowServerNotice show={isPlanSlow} />
          <Skeleton variant="card" height="160px" />
          <Skeleton variant="card" height="160px" />
        </div>
      )}

      {!loading && !generating && error && (
        <Card>
          <p className={styles.errorText} role="alert">
            {error}
          </p>
          <div style={{ marginTop: 'var(--space-3)' }}>
            <Button variant="primary" size="sm" onClick={retry}>
              Retry
            </Button>
          </div>
        </Card>
      )}

      {!loading && !generating && !error && plan && (
        <>
          <div className={styles.metaBar}>
            <span className={styles.sourceBadge}>
              {plan.source === 'gemini' ? '✨ AI-personalized' : '📘 Standard guidance'}
            </span>
            {plan.created_at && (
              <span className={styles.metaTime}>
                Generated {formatFetchedAt(plan.created_at, activeHousehold?.timezone)}
              </span>
            )}
          </div>

          {plan.language_note && (
            <p className={styles.languageNote} role="status">
              {plan.language_note}
            </p>
          )}

          {showHeadline && (
            <Card className={styles.headlineCard}>
              <h2 className={styles.headline}>{plan.headline}</h2>
              <p className={styles.summary}>{plan.summary}</p>
            </Card>
          )}

          {actionError && (
            <p className={styles.errorText} role="alert">
              {actionError}
            </p>
          )}

          <div className={styles.cardsList}>
            {items.map((item) => (
              <RecommendationCard
                key={item.key}
                item={item}
                isDone={completedToday.includes(item.key)}
                onToggleDone={toggleAction}
              />
            ))}
          </div>
        </>
      )}

      <p className={styles.disclaimer} role="note">
        General environmental information, not medical advice. Never change prescribed medication
        based on app guidance; consult a doctor if anyone experiences breathing symptoms.
      </p>
    </section>
  );
}

