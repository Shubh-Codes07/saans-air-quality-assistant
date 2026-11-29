import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { classifyAqi } from '@shared/airRules';
import { apiFetch } from '../lib/api';
import { AQI_BANDS } from '../lib/aqiBands';
import { formatFetchedAt } from '../lib/dateFormat';
import { useGuestDemo } from '../hooks/useGuestDemo';
import ThemeToggle from '../components/ThemeToggle/ThemeToggle';
import { Button, Card, Skeleton, SkipToContent } from '../components/ui';
import CommunityHero from './components/CommunityHero';
import CommunityWindows from './components/CommunityWindows';
import CommunityActions from './components/CommunityActions';
import styles from './CommunityShare.module.css';

/**
 * Public, privacy-safe community air quality view accessed via a household share token.
 */
export default function CommunityShare() {
  const { shareToken } = useParams();
  const { startDemo, isStartingDemo: startingDemo } = useGuestDemo();

  const [payload, setPayload] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [unavailableMsg, setUnavailableMsg] = useState('');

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

  const handleGetOwnPlan = () => startDemo({ skipIfAuthenticated: true });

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
            <p className={`${styles.mutedText} ${styles.statusMessage}`}>
              This share link may have been reset or removed.
            </p>
            <div className={styles.statusActions}>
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
            <p className={`${styles.mutedText} ${styles.statusMessage}`} role="status">
              {unavailableMsg || 'Live air quality data is temporarily unavailable.'}
            </p>
            <div className={styles.statusActions}>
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

            <CommunityHero air={air} cls={cls} uiBand={uiBand} />

            <CommunityWindows windows={payload.windows} />

            <CommunityActions actions={payload.community_actions} />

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
