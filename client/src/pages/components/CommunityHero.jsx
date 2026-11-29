import { Card } from '../../components/ui';
import styles from '../CommunityShare.module.css';

/**
 * Hero card showing the city's current US AQI, band, meaning, and dominant pollutant.
 */
export default function CommunityHero({ air, cls, uiBand }) {
  return (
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
  );
}

