import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { classifyAqi } from '@shared/airRules';
import { apiFetch } from '../lib/api';
import { AQI_BANDS } from '../lib/aqiBands';
import { formatWindowRange, formatFetchedAt } from '../lib/dateFormat';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from '../components/ThemeToggle/ThemeToggle';
import { Button, Card, Skeleton, SkipToContent } from '../components/ui';
import styles from './CommunityShare.module.css';

export default function CommunityShare() {
  const { shareToken } = useParams();
  const navigate = useNavigate();
  const { user, signInAsGuest } = useAuth();

  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [unavailableMsg, setUnavailableMsg] = useState('');
  const [startingDemo, setStartingDemo] = useState(false);

  const loadShared = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    setUnavailableMsg('');
    try {
      const res = await apiFetch(`/shared/${encodeURIComponent(shareToken || '')}`);
      setPayload(res.data);
    } catch (err) {
      if (err.status === 404) {
        setNotFound(true);
      } else {
        setUnavailableMsg(err.message || 'Live air quality data is temporarily unavailable.');
        setPayload(err.data?.data || null);
      }
    } finally {
      setLoading(false);
    }
  }, [shareToken]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadShared();
    });
    return () => {
      active = false;
    };
  }, [loadShared]);

  useEffect(() => {
    const city = payload?.city_name;
    document.title = city ? `${city} Community Air Plan — Saans` : 'Community Air Plan — Saans';
  }, [payload?.city_name]);

  const handleGetOwnPlan = async () => {
    if (user) {
      navigate('/dashboard');
      return;
    }
    setStartingDemo(true);
    try {
      await signInAsGuest();
      navigate('/dashboard');
    } catch {
      navigate('/login');
    } finally {
      setStartingDemo(false);
    }
  };

  const air = payload?.air;
  const cls = classifyAqi(air?.current_aqi);
  const uiBand = AQI_BANDS[air?.band] || AQI_BANDS[cls.band] || {
    icon: '⚪',
    fgVar: '--color-text',
    bgVar: '--color-bg-alt',
    borderVar: '--color-border',
  };

  return (
    <div className={styles.page}>
      <SkipToContent />

      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.brand}>
            <span aria-hidden="true">🌬️</span>
            <span>Saans</span>
          </Link>
          <div className={styles.headerActions}>
            <ThemeToggle />
            <Button
              type="button"
              variant="accent"
              size="sm"
              onClick={handleGetOwnPlan}
              disabled={startingDemo}
            >
              {startingDemo ? 'Starting...' : 'Get your own household plan'}
            </Button>
          </div>
        </div>
      </header>

      <main id="main-content" className={styles.main}>
        {loading && (
          <div aria-busy="true" aria-label="Loading community air plan" className={styles.stack}>
            <Skeleton variant="title" />
            <Skeleton variant="card" height="160px" />
            <Skeleton variant="card" height="160px" />
          </div>
        )}

        {!loading && notFound && (
          <Card>
            <h1>Community link not found</h1>
            <p className={styles.mutedText} style={{ marginTop: 'var(--space-2)' }}>
              This share link may have been reset or removed.
            </p>
            <div style={{ marginTop: 'var(--space-4)' }}>
              <Button type="button" variant="primary" onClick={handleGetOwnPlan}>
                Get your own household plan
              </Button>
            </div>
          </Card>
        )}

        {!loading && !notFound && (unavailableMsg || air?.available === false) && (
          <Card>
            <h1>
              {payload?.city_name
                ? `${payload.city_name} — Air Data Unavailable`
                : 'Air Data Unavailable'}
            </h1>
            <p className={styles.mutedText} role="status" style={{ marginTop: 'var(--space-2)' }}>
              {unavailableMsg || 'Live air quality data is temporarily unavailable.'}
            </p>
            <div style={{ marginTop: 'var(--space-4)' }}>
              <Button type="button" variant="primary" onClick={loadShared}>
                Retry
              </Button>
            </div>
          </Card>
        )}

        {!loading && !notFound && !unavailableMsg && air?.available && (
          <div className={styles.stack}>
            <div>
              <h1>
                {payload.city_name}
                {payload.country ? `, ${payload.country}` : ''} — Community Air Today
              </h1>
              <p className={styles.mutedText}>
                Public neighbourhood guidance (standard thresholds)
              </p>
            </div>

            {/* Hero AQI */}
            <Card
              className={styles.heroCard}
              style={{
                backgroundColor: `var(${uiBand.bgVar})`,
                borderColor: `var(${uiBand.borderVar})`,
                color: `var(${uiBand.fgVar})`,
              }}
            >
              <span className={styles.aqiLabel}>Current US AQI</span>
              <div className={styles.aqiRow}>
                <span className={styles.aqiNumber}>{air.current_aqi ?? '—'}</span>
                <span className={styles.bandBadge}>
                  <span aria-hidden="true">{uiBand.icon}</span>
                  <span>{air.band_label || cls.label}</span>
                </span>
              </div>
              <p>{cls.meaning}</p>
              {air.dominant_pollutant && (
                <p className={styles.domText}>
                  Primary pollutant: <strong>{air.dominant_pollutant.label}</strong> (
                  {air.dominant_pollutant.value} {air.dominant_pollutant.unit})
                </p>
              )}
            </Card>

            {/* Safe Time Windows */}
            <section aria-labelledby="comm-windows-heading">
              <h2 id="comm-windows-heading" className={styles.sectionTitle}>
                Safe time windows today
              </h2>
              <div className={styles.windowsGrid}>
                {[
                  { key: 'outdoor_exercise', label: 'Outdoor exercise', icon: '🏃' },
                  { key: 'ventilation', label: 'Ventilating indoors', icon: '🪟' },
                ].map((item) => {
                  const win = payload.windows?.[item.key];
                  return (
                    <Card key={item.key}>
                      <h3 className={styles.windowTitle}>
                        <span aria-hidden="true">{item.icon}</span> {item.label}
                      </h3>
                      {win?.hasSafeWindow && win.safeWindows?.length > 0 ? (
                        <p className={styles.windowText}>
                          Best:{' '}
                          <strong>
                            {formatWindowRange(
                              win.safeWindows[0].startLabel,
                              win.safeWindows[0].endLabel,
                            )}
                          </strong>{' '}
                          (avg AQI {win.safeWindows[0].avgAqi})
                        </p>
                      ) : (
                        <p className={styles.mutedText}>
                          {win?.message || 'No safe window today under standard thresholds.'}
                        </p>
                      )}
                    </Card>
                  );
                })}
              </div>
            </section>

            {/* What neighbours can do today */}
            <section aria-labelledby="neighbours-heading">
              <h2 id="neighbours-heading" className={styles.sectionTitle}>
                What neighbours can do today
              </h2>
              <div className={styles.actionsList}>
                {(payload.community_actions || []).map((act) => (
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

            {/* Footer */}
            <footer className={styles.footer}>
              <p className={styles.mutedText}>
                <strong>Source:</strong> Open-Meteo, modeled estimate, US AQI scale; may differ from
                local monitoring stations (such as CPCB). Updated{' '}
                {formatFetchedAt(air.fetchedAt, air.timezone)}.
              </p>
              <p className={styles.disclaimer} role="note">
                General environmental information, not medical advice. Consult a doctor for
                breathing symptoms.
              </p>
            </footer>
          </div>
        )}
      </main>
    </div>
  );
}
