import { Card, VisuallyHidden } from '../../../components/ui';
import styles from '../Impact.module.css';

function formatShortDay(isoDate) {
  const ms = Date.parse(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(ms)) return isoDate;
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(ms));
}

/**
 * 7-day completion strip with an accessible visually-hidden table alternative.
 */
export default function ImpactWeekStrip({ days }) {
  return (
    <Card>
      <h2 className={styles.sectionTitle}>Last 7 days</h2>
      <div className={styles.dayStrip} role="list" aria-label="Actions completed per day">
        {days.map((day) => (
          <div
            key={day.date}
            role="listitem"
            className={`${styles.dayCell} ${day.count > 0 ? styles['dayCell--active'] : ''}`}
          >
            <span className={styles.dayLabel}>{formatShortDay(day.date)}</span>
            <span className={styles.dayCount}>{day.count} done</span>
          </div>
        ))}
      </div>

      <VisuallyHidden as="div">
        <table>
          <caption>Actions completed over the last 7 days</caption>
          <thead>
            <tr>
              <th>Date</th>
              <th>Actions completed</th>
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr key={day.date}>
                <td>{day.date}</td>
                <td>{day.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </VisuallyHidden>
    </Card>
  );
}

