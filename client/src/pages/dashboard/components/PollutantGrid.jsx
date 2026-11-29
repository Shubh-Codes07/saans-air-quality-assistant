import styles from '../Today.module.css';

const POLLUTANT_LIST = [
  { key: 'pm2_5', label: 'PM2.5', unit: 'µg/m³' },
  { key: 'pm10', label: 'PM10', unit: 'µg/m³' },
  { key: 'no2', label: 'NO₂', unit: 'µg/m³' },
  { key: 'so2', label: 'SO₂', unit: 'µg/m³' },
  { key: 'co', label: 'CO', unit: 'µg/m³' },
  { key: 'o3', label: 'O₃', unit: 'µg/m³' },
];

export default function PollutantGrid({ current, dominantKey }) {
  return (
    <section aria-labelledby="pollutants-heading">
      <h2 id="pollutants-heading" className={styles.sectionTitle}>
        Right now
      </h2>
      <div className={styles.pollutantGrid}>
        {POLLUTANT_LIST.map((p) => {
          const rawVal = current?.[p.key];
          const isDominant = dominantKey === p.key;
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
  );
}

