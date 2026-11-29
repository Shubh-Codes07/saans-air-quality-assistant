import { Card, VisuallyHidden } from '../../../components/ui';
import { formatHourLabel12h } from '../../../lib/dateFormat';
import { getBandMeta } from './todayHelpers';
import styles from '../Today.module.css';

export default function ForecastStrip({ hourly, selectedHourIdx, onSelectHour }) {
  const maxHourlyAqi = Math.max(100, ...hourly.map((h) => Number(h.aqi) || 0));
  const selectedHour = hourly[selectedHourIdx] || null;
  const selectedHourBand = selectedHour ? getBandMeta(selectedHour.aqi) : null;

  return (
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
              numericAqi !== null
                ? Math.max(18, Math.round((numericAqi / maxHourlyAqi) * 100))
                : 12;
            const isCurrent = idx === 0;
            const isSelected = idx === selectedHourIdx;

            return (
              <button
                key={hr.time}
                type="button"
                className={`${styles.forecastBarBtn} ${isSelected ? styles['forecastBarBtn--selected'] : ''}`}
                onClick={() => onSelectHour(idx)}
                onFocus={() => onSelectHour(idx)}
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
                    <td>
                      {hr.aqi !== null && hr.aqi !== undefined ? Math.round(hr.aqi) : 'Unavailable'}
                    </td>
                    <td>{band.label}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </VisuallyHidden>
      </Card>
    </section>
  );
}

