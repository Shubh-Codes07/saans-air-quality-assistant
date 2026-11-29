import { useState, useEffect } from 'react';
import { AQI_BANDS } from '../../lib/aqiBands';
import styles from './HeroAirScene.module.css';

const EXAMPLE_LEVELS = [
  { key: 'hazardous', aqi: 340, hazeOpacity: 0.72 },
  { key: 'very_unhealthy', aqi: 235, hazeOpacity: 0.58 },
  { key: 'unhealthy', aqi: 172, hazeOpacity: 0.44 },
  { key: 'sensitive', aqi: 124, hazeOpacity: 0.30 },
  { key: 'moderate', aqi: 72, hazeOpacity: 0.18 },
  { key: 'good', aqi: 34, hazeOpacity: 0.08 },
];

const CYCLE_INTERVAL_MS = 3000;

function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Decorative animated air-quality skyline scene with a cycling example badge.
 * Animates only transform and opacity, pauses when tab is hidden, and renders
 * a static view when prefers-reduced-motion is enabled.
 */
export default function HeroAirScene() {
  const [reducedMotion] = useState(() => prefersReducedMotion());
  const [isHidden, setIsHidden] = useState(
    () => typeof document !== 'undefined' && document.visibilityState === 'hidden',
  );
  const [levelIdx, setLevelIdx] = useState(() => (reducedMotion ? 5 : 0));

  useEffect(() => {
    const handleVisibility = () => {
      setIsHidden(document.visibilityState === 'hidden');
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, []);

  useEffect(() => {
    if (reducedMotion || isHidden) return undefined;
    const timer = setInterval(() => {
      setLevelIdx((prev) => (prev + 1) % EXAMPLE_LEVELS.length);
    }, CYCLE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [reducedMotion, isHidden]);

  const active = EXAMPLE_LEVELS[levelIdx];
  const band = AQI_BANDS[active.key];

  return (
    <div
      className={`${styles.sceneWrapper} ${isHidden ? styles['sceneWrapper--paused'] : ''}`}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
    >
      {/* Decorative SVG Skyline + Haze + Breath Ring */}
      <div className={styles.svgFrame} aria-hidden="true">
        <svg
          viewBox="0 0 360 220"
          className={styles.svg}
          focusable="false"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Central pulsing breath ring */}
          <circle cx="180" cy="82" r="46" className={styles.breathRingOuter} />
          <circle cx="180" cy="82" r="30" className={styles.breathRingInner} />

          {/* City skyline silhouette */}
          <path
            d="M0 220V160h26v-36h24v20h18v-54h28v38h16v-26h26v46h20v-68h32v52h18v-32h28v44h18v-56h30v36h22v-22h28v58h26v60H0Z"
            className={styles.skyline}
          />
        </svg>

        {/* Soft haze layers whose opacity eases down as air improves */}
        <div
          className={`${styles.hazeLayer} ${styles.hazeLayerOne}`}
          style={{ opacity: active.hazeOpacity }}
        />
        <div
          className={`${styles.hazeLayer} ${styles.hazeLayerTwo}`}
          style={{ opacity: Math.max(0.05, active.hazeOpacity * 0.75) }}
        />
      </div>

      {/* Illustrative example card (NOT live data, NOT aria-live) */}
      <div
        className={styles.exampleCard}
        role="region"
        aria-label="Illustration: example air quality levels"
        style={{
          backgroundColor: `var(${band.bgVar})`,
          borderColor: `var(${band.borderVar})`,
          color: `var(${band.fgVar})`,
        }}
      >
        <span className={styles.exampleCaption}>Illustration: example values</span>
        <div className={styles.exampleRow}>
          <span className={styles.exampleAqi}>AQI {active.aqi}</span>
          <span className={styles.exampleBand}>
            <span aria-hidden="true">{band.icon}</span>
            <span>{band.label}</span>
          </span>
        </div>
      </div>
    </div>
  );
}

