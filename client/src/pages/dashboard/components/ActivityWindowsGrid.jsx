import { Card } from '../../../components/ui';
import { formatWindowRange } from '../../../lib/dateFormat';
import styles from '../Today.module.css';

const ACTIVITY_CARDS = [
  { key: 'outdoor_exercise', title: 'Outdoor exercise', icon: '🏃' },
  { key: 'commute', title: 'Commute', icon: '🚆' },
  { key: 'kids_outdoor_play', title: "Kids' outdoor play", icon: '🪁' },
  { key: 'ventilation', title: 'Ventilating your home', icon: '🪟' },
];

export default function ActivityWindowsGrid({ windows }) {
  return (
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
  );
}

