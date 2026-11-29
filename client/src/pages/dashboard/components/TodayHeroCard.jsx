import { Card } from '../../../components/ui';
import { getBandMeta } from './todayHelpers';
import styles from '../Today.module.css';

const RISK_META = {
  low: { label: 'Low Risk', symbol: '✓' },
  moderate: { label: 'Moderate Risk', symbol: '○' },
  high: { label: 'High Risk', symbol: '▲' },
  severe: { label: 'Severe Risk', symbol: '⚠' },
};

export default function TodayHeroCard({ currentAqi, summary }) {
  const currentBand = getBandMeta(currentAqi);
  const riskMeta = RISK_META[summary?.riskLevel] || RISK_META.moderate;

  return (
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
              {currentAqi !== null && currentAqi !== undefined ? Math.round(currentAqi) : '—'}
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
  );
}

