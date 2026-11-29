import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Navigate } from 'react-router-dom';
import { apiFetch } from '../../lib/api';
import { formatFetchedAt } from '../../lib/dateFormat';
import { useSlowLoading } from '../../hooks/useSlowLoading';
import { isValidUuid } from '../../lib/validation';
import SlowServerNotice from '../../components/SlowServerNotice/SlowServerNotice';
import { Card, Button, Skeleton } from '../../components/ui';
import TodayHeroCard from './components/TodayHeroCard';
import PollutantGrid from './components/PollutantGrid';
import ForecastStrip from './components/ForecastStrip';
import ActivityWindowsGrid from './components/ActivityWindowsGrid';
import TopActionsCard from './components/TopActionsCard';
import CommunityShareCard from './components/CommunityShareCard';
import styles from './Today.module.css';

/** Duration (ms) to display the "Copied link" confirmation state. */
const COPY_FEEDBACK_MS = 2500;

export default function Today() {
  const { householdId } = useParams();
  const navigate = useNavigate();
  const isValidId = isValidUuid(householdId);
  const [data, setData] = useState(null);
  const [planPreview, setPlanPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedHourIdx, setSelectedHourIdx] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resettingToken, setResettingToken] = useState(false);
  const [shareError, setShareError] = useState('');
  const isTodaySlow = useSlowLoading(loading);

  const loadToday = useCallback(async () => {
    if (!isValidId) return;
    setLoading(true);
    setError('');
    try {
      const [todayRes, planRes] = await Promise.all([
        apiFetch(`/households/${householdId}/today`),
        apiFetch(`/households/${householdId}/plan`).catch(() => null),
      ]);
      setData(todayRes.data);
      const maybePlan = planRes?.data;
      setPlanPreview(Array.isArray(maybePlan?.top_3_keys) ? maybePlan : null);
      setSelectedHourIdx(0);
    } catch (err) {
      if (err.status === 404) {
        navigate('/dashboard', { replace: true });
      } else {
        setError(err.message || 'Unable to load today’s air quality.');
      }
    } finally {
      setLoading(false);
    }
  }, [householdId, isValidId, navigate]);

  useEffect(() => {
    if (!isValidId) return undefined;
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadToday();
    });
    return () => {
      active = false;
    };
  }, [loadToday, isValidId]);

  useEffect(() => {
    const city = data?.household?.city_name;
    document.title = city ? `Today's Air — ${city} — Saans` : "Today's Air — Saans";
  }, [data?.household?.city_name]);

  useEffect(() => {
    const hhId = data?.household?.id;
    if (!hhId || planPreview) return undefined;
    let active = true;
    apiFetch(`/households/${hhId}/plan`, {
      method: 'POST',
      body: JSON.stringify({
        language: data.household.preferred_language || 'en',
        force: false,
      }),
    })
      .then((res) => {
        if (active && Array.isArray(res?.data?.top_3_keys)) {
          setPlanPreview(res.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [data?.household?.id, data?.household?.preferred_language, planPreview]);

  if (!isValidId) {
    return <Navigate to="/dashboard" replace />;
  }

  if (loading) {
    return (
      <section aria-busy="true" aria-label="Loading today's air quality" className={styles.stack}>
        <Skeleton variant="title" />
        <SlowServerNotice show={isTodaySlow} />
        <Skeleton variant="card" height="170px" />
        <Skeleton variant="card" height="140px" />
        <Skeleton variant="card" height="180px" />
      </section>
    );
  }

  if (error) {
    return (
      <section className={styles.stack} aria-labelledby="error-heading">
        <h1 id="error-heading">Unable to load today&apos;s air</h1>
        <Card>
          <p className={styles.errorText} role="alert">
            {error}
          </p>
          <div className={styles.actionRow}>
            <Button variant="primary" onClick={loadToday}>
              Retry
            </Button>
          </div>
        </Card>
      </section>
    );
  }

  const handleCopyShareLink = async () => {
    if (!data?.household?.share_token) return;
    setShareError('');
    const shareUrl = `${window.location.origin}/c/${data.household.share_token}`;
    try {
      await navigator.clipboard?.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), COPY_FEEDBACK_MS);
    } catch {
      setCopiedLink(false);
      setShareError('Unable to copy link automatically. Please copy the URL from your browser.');
    }
  };

  const handleResetShareToken = async () => {
    setShareError('');
    setResettingToken(true);
    try {
      const res = await apiFetch(`/households/${householdId}/regenerate-share-token`, {
        method: 'POST',
      });
      setData((prev) => (prev ? { ...prev, household: res.data } : prev));
      setConfirmReset(false);
    } catch (err) {
      setShareError(err.message || 'Unable to reset share link. Please try again.');
    } finally {
      setResettingToken(false);
    }
  };

  const { household, air, summary, windows } = data || {};

  if (!air || air.available === false) {
    return (
      <section className={styles.stack} aria-labelledby="unavailable-heading">
        <h1 id="unavailable-heading">
          {household?.city_name
            ? `${household.city_name} — Air Data Unavailable`
            : 'Air Data Unavailable'}
        </h1>
        <Card>
          <p className={styles.mutedText} role="status">
            {air?.message || 'Live air quality data is temporarily unavailable.'}
          </p>
          <div className={styles.actionRow}>
            <Button variant="primary" onClick={loadToday}>
              Retry
            </Button>
          </div>
        </Card>
      </section>
    );
  }

  return (
    <section className={styles.stack} aria-labelledby="today-heading">
      <div className={styles.headerRow}>
        <div>
          <h1 id="today-heading">
            Today in {household?.city_name}
            {household?.country ? `, ${household.country}` : ''}
          </h1>
          <p className={styles.mutedText}>
            Personalized for a {summary?.sensitivity || 'standard'} household
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadToday}>
          Refresh
        </Button>
      </div>

      <TodayHeroCard currentAqi={air.current?.aqi} summary={summary} />

      <PollutantGrid current={air.current} dominantKey={summary?.dominantPollutant?.key} />

      <ForecastStrip
        hourly={air.hourly || []}
        selectedHourIdx={selectedHourIdx}
        onSelectHour={setSelectedHourIdx}
      />

      <ActivityWindowsGrid windows={windows} />

      <TopActionsCard householdId={householdId} planPreview={planPreview} />

      {household?.share_token && (
        <CommunityShareCard
          copiedLink={copiedLink}
          confirmReset={confirmReset}
          resettingToken={resettingToken}
          shareError={shareError}
          onCopyLink={handleCopyShareLink}
          onRequestReset={() => setConfirmReset(true)}
          onConfirmReset={handleResetShareToken}
          onCancelReset={() => setConfirmReset(false)}
        />
      )}

      <footer className={styles.todayFooter}>
        <div className={styles.sourceRow}>
          <p className={styles.sourceText}>
            <strong>Source:</strong> Open-Meteo, modeled estimate, US AQI scale; may differ from
            local monitoring stations (such as CPCB). Updated{' '}
            {formatFetchedAt(air.fetchedAt, household?.timezone)}.
          </p>
          <Button variant="outline" size="sm" onClick={loadToday}>
            Refresh data
          </Button>
        </div>
        <p className={styles.disclaimer} role="note">
          General environmental information, not medical advice. Never change prescribed medication
          based on app guidance; consult a doctor if anyone experiences breathing symptoms.
        </p>
      </footer>
    </section>
  );
}
