import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Navigate, Link } from 'react-router-dom';
import { classifyAqi } from '@shared/airRules';
import { apiFetch } from '../../lib/api';
import { AQI_BANDS } from '../../lib/aqiBands';
import { formatHourLabel12h, formatWindowRange, formatFetchedAt } from '../../lib/dateFormat';
import { useSlowLoading } from '../../hooks/useSlowLoading';
import SlowServerNotice from '../../components/SlowServerNotice/SlowServerNotice';
import { Card, Button, Skeleton, VisuallyHidden } from '../../components/ui';
import styles from './Today.module.css';

const POLLUTANT_LIST = [
  { key: 'pm2_5', label: 'PM2.5', unit: 'µg/m³' },
  { key: 'pm10', label: 'PM10', unit: 'µg/m³' },
  { key: 'no2', label: 'NO₂', unit: 'µg/m³' },
  { key: 'so2', label: 'SO₂', unit: 'µg/m³' },
  { key: 'co', label: 'CO', unit: 'µg/m³' },
  { key: 'o3', label: 'O₃', unit: 'µg/m³' },
];

const ACTIVITY_CARDS = [
  { key: 'outdoor_exercise', title: 'Outdoor exercise', icon: '🏃' },
  { key: 'commute', title: 'Commute', icon: '🚆' },
  { key: 'kids_outdoor_play', title: "Kids' outdoor play", icon: '🪁' },
  { key: 'ventilation', title: 'Ventilating your home', icon: '🪟' },
];

const RISK_META = {
  low: { label: 'Low Risk', symbol: '✓' },
  moderate: { label: 'Moderate Risk', symbol: '○' },
  high: { label: 'High Risk', symbol: '▲' },
  severe: { label: 'Severe Risk', symbol: '⚠' },
};

function getBandMeta(aqi) {
  const cls = classifyAqi(aqi);
  return {
    ...cls,
    ui: AQI_BANDS[cls.band] || {
      key: 'unknown',
      label: cls.label,
      icon: '⚪',
      symbol: '?',
      fgVar: '--color-text',
      bgVar: '--color-bg-alt',
      borderVar: '--color-border',
    },
  };
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function Today() {
  const { householdId } = useParams();
  const navigate = useNavigate();
  const isValidId = Boolean(householdId && UUID_REGEX.test(householdId));
  const [data, setData] = useState(null);
  const [planPreview, setPlanPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedHourIdx, setSelectedHourIdx] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resettingToken, setResettingToken] = useState(false);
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

  // Background pre-generation of today's plan once household loads (non-blocking, silent)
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
    const shareUrl = `${window.location.origin}/c/${data.household.share_token}`;
    try {
      await navigator.clipboard?.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  const handleResetShareToken = async () => {
    setResettingToken(true);
    try {
      const res = await apiFetch(`/households/${householdId}/regenerate-share-token`, {
        method: 'POST',
      });
      setData((prev) => (prev ? { ...prev, household: res.data } : prev));
      setConfirmReset(false);
    } catch {
      // keep existing token if regeneration fails
    } finally {
      setResettingToken(false);
    }
  };

  const { household, air, summary, windows } = data || {};

  if (!air || air.available === false) {
    return (
      <section className={styles.stack} aria-labelledby="unavailable-heading">
        <h1 id="unavailable-heading">
          {household?.city_name ? `${household.city_name} — Air Data Unavailable` : 'Air Data Unavailable'}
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

  const currentBand = getBandMeta(air.current?.aqi);
  const riskMeta = RISK_META[summary?.riskLevel] || RISK_META.moderate;
  const domKey = summary?.dominantPollutant?.key;
  const hourly = air.hourly || [];
  const maxHourlyAqi = Math.max(100, ...hourly.map((h) => Number(h.aqi) || 0));
  const selectedHour = hourly[selectedHourIdx] || null;
  const selectedHourBand = selectedHour ? getBandMeta(selectedHour.aqi) : null;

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

      {/* Hero AQI & Household Risk Card */}
      <Card
        className={styles.heroCard}
        style={{
          backgroundColor: `var(${currentBand.ui.bgVar})`,
          borderColor: `var(${currentBand.ui.borderVar})`,
          color: `var(${currentBand.ui.fgVar})`,
        }}
      >
        <div className={styles.heroTop}>
          <div className={styles.aqiBlock}>
            <span className={styles.aqiLabel}>Current US AQI</span>
            <div className={styles.aqiValueRow}>
              <span className={styles.aqiNumber}>
                {air.current?.aqi !== null && air.current?.aqi !== undefined
                  ? Math.round(air.current.aqi)
                  : '—'}
              </span>
              <span className={styles.bandBadge}>
                <span aria-hidden="true">{currentBand.ui.icon}</span>
                <span>{currentBand.label}</span>
              </span>
            </div>
          </div>

          <div className={styles.riskBadge}>
            <span aria-hidden="true">{riskMeta.symbol}</span>
            <span>Household: {riskMeta.label}</span>
          </div>
        </div>

        <p className={styles.heroMeaning}>{currentBand.meaning}</p>
        {summary?.reason && <p className={styles.heroReason}>{summary.reason}</p>}
      </Card>

      {/* Right Now Pollutant Grid */}
      <section aria-labelledby="pollutants-heading">
        <h2 id="pollutants-heading" className={styles.sectionTitle}>
          Right now
        </h2>
        <div className={styles.pollutantGrid}>
          {POLLUTANT_LIST.map((p) => {
            const rawVal = air.current?.[p.key];
            const isDominant = domKey === p.key;
            return (
              <div
                key={p.key}
                className={`${styles.pollutantCard} ${isDominant ? styles['pollutantCard--dominant'] : ''}`}
              >
                <div className={styles.pollutantHeader}>
                  <span className={styles.pollutantName}>{p.label}</span>
                  {isDominant && <span className={styles.dominantTag}>Primary driver</span>}
                </div>
                <div className={styles.pollutantValue}>
                  {rawVal !== null && rawVal !== undefined ? rawVal : '—'}{' '}
                  <span className={styles.pollutantUnit}>{p.unit}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 24-Hour Forecast Strip */}
      <section aria-labelledby="forecast-heading">
        <h2 id="forecast-heading" className={styles.sectionTitle}>
          Next 24 hours
        </h2>
        <Card>
          <div
            className={styles.forecastStrip}
            role="group"
            aria-label="24-hour AQI forecast bars"
          >
            {hourly.map((hr, idx) => {
              const band = getBandMeta(hr.aqi);
              const hour12 = formatHourLabel12h(hr.time);
              const numericAqi = hr.aqi !== null && hr.aqi !== undefined ? Math.round(hr.aqi) : null;
              const heightPct =
                numericAqi !== null ? Math.max(18, Math.round((numericAqi / maxHourlyAqi) * 100)) : 12;
              const isCurrent = idx === 0;
              const isSelected = idx === selectedHourIdx;

              return (
                <button
                  key={hr.time}
                  type="button"
                  className={`${styles.forecastBarBtn} ${isSelected ? styles['forecastBarBtn--selected'] : ''}`}
                  onClick={() => setSelectedHourIdx(idx)}
                  onFocus={() => setSelectedHourIdx(idx)}
                  aria-label={`${hour12}${isCurrent ? ' (current hour)' : ''}, AQI ${numericAqi ?? 'unavailable'}, ${band.label}`}
                >
                  <span className={styles.barAqiText}>{numericAqi ?? '—'}</span>
                  <span className={styles.barTrack}>
                    <span
                      className={styles.barFill}
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor: `var(${band.ui.bgVar})`,
                        borderColor: `var(${band.ui.borderVar})`,
                        color: `var(${band.ui.fgVar})`,
                      }}
                    >
                      <span aria-hidden="true" className={styles.barSymbol}>
                        {band.ui.symbol}
                      </span>
                    </span>
                  </span>
                  <span className={styles.barTimeLabel}>
                    {hour12}
                    {isCurrent && <span className={styles.nowTag}>Now</span>}
                  </span>
                </button>
              );
            })}
          </div>

          {selectedHour && selectedHourBand && (
            <p className={styles.selectedHourStatus} role="status">
              <strong>{formatHourLabel12h(selectedHour.time)}</strong>
              {selectedHourIdx === 0 ? ' (Current hour)' : ''}: US AQI{' '}
              <strong>{selectedHour.aqi !== null ? Math.round(selectedHour.aqi) : 'Unavailable'}</strong>{' '}
              — {selectedHourBand.label} ({selectedHourBand.ui.symbol})
            </p>
          )}

          {/* Accessible table alternative for screen readers */}
          <VisuallyHidden as="div">
            <table>
              <caption>24-hour hourly air quality forecast</caption>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>US AQI</th>
                  <th>Category</th>
                </tr>
              </thead>
              <tbody>
                {hourly.map((hr) => {
                  const band = getBandMeta(hr.aqi);
                  return (
                    <tr key={hr.time}>
                      <td>{formatHourLabel12h(hr.time)}</td>
                      <td>{hr.aqi !== null && hr.aqi !== undefined ? Math.round(hr.aqi) : 'Unavailable'}</td>
                      <td>{band.label}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </VisuallyHidden>
        </Card>
      </section>

      {/* Best and Worst Times */}
      <section aria-labelledby="windows-heading">
        <h2 id="windows-heading" className={styles.sectionTitle}>
          Best and worst times today
        </h2>
        <div className={styles.windowsGrid}>
          {ACTIVITY_CARDS.map((act) => {
            const win = windows?.[act.key];
            return (
              <Card key={act.key} className={styles.windowCard}>
                <h3 className={styles.windowTitle}>
                  <span aria-hidden="true">{act.icon}</span> {act.title}
                </h3>

                {win?.hasSafeWindow ? (
                  <div className={styles.windowSection}>
                    <span className={styles.windowSubLabel}>Best time(s):</span>
                    <ul className={styles.windowList}>
                      {win.safeWindows.slice(0, 2).map((w) => (
                        <li key={`${w.startTime}-${w.endTime}`}>
                          <strong>{formatWindowRange(w.startLabel, w.endLabel)}</strong> (avg AQI{' '}
                          {w.avgAqi})
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className={styles.noSafeText} role="status">
                    {win?.message || 'No safe window today under your household thresholds.'}
                  </p>
                )}

                {win?.avoidWindows?.length > 0 && (
                  <div className={styles.windowSection}>
                    <span className={styles.avoidSubLabel}>Hours to avoid:</span>
                    <ul className={styles.windowList}>
                      {win.avoidWindows.slice(0, 2).map((w) => (
                        <li key={`${w.startTime}-${w.endTime}`}>
                          {formatWindowRange(w.startLabel, w.endLabel)} (avg AQI {w.avgAqi})
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      {/* Top 3 actions today card */}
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

      {/* Share with your community card */}
      {household?.share_token && (
        <section aria-labelledby="share-community-heading">
          <Card>
            <h2 id="share-community-heading" className={styles.sectionTitle}>
              Share with your community
            </h2>
            <p className={styles.mutedText}>
              Share today&apos;s city AQI, safe windows, and neighbour-friendly actions without
              exposing your household details.
            </p>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 'var(--space-2)',
                marginTop: 'var(--space-3)',
                alignItems: 'center',
              }}
            >
              <Button type="button" variant="primary" size="sm" onClick={handleCopyShareLink}>
                {copiedLink ? '✓ Copied link' : 'Copy link'}
              </Button>
              {!confirmReset ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmReset(true)}
                >
                  Reset link
                </Button>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={handleResetShareToken}
                    disabled={resettingToken}
                  >
                    {resettingToken ? 'Resetting...' : 'Confirm reset'}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setConfirmReset(false)}
                    disabled={resettingToken}
                  >
                    Cancel
                  </Button>
                </>
              )}
            </div>
          </Card>
        </section>
      )}

      {/* Footer: Data Source, Timestamp, Refresh, Medical Disclaimer */}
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
