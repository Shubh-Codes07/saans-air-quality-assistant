import { Card } from '../../components/ui';
import { formatWindowRange } from '../../lib/dateFormat';
import styles from '../CommunityShare.module.css';

const COMMUNITY_WINDOW_ITEMS = [
  { key: 'outdoor_exercise', label: 'Outdoor exercise', icon: '🏃' },
  { key: 'ventilation', label: 'Ventilating indoors', icon: '🪟' },
];

/**
 * Displays today's safe outdoor exercise and indoor ventilation windows under standard thresholds.
 */
export default function CommunityWindows({ windows }) {
  return (
    <section aria-labelledby="comm-windows-heading">
      <h2 id="comm-windows-heading" className={styles.sectionTitle}>
        Safe time windows today
      </h2>
      <div className={styles.windowsGrid}>
        {COMMUNITY_WINDOW_ITEMS.map((item) => {
          const win = windows?.[item.key];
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
  );
}

