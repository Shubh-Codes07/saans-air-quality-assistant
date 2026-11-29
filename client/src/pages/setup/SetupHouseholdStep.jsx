import styles from '../Setup.module.css';

export default function SetupHouseholdStep({ form, onChange }) {
  return (
    <div className={styles.stepBody}>
      <p className={styles.stepDesc}>
        Select everyone who regularly lives in your home so we can apply stricter safety thresholds
        when needed.
      </p>

      <div className={styles.checkboxList}>
        <label className={styles.checkboxItem}>
          <input
            type="checkbox"
            checked={form.has_children}
            onChange={(e) => onChange('has_children', e.target.checked)}
          />
          <span>Children (under 18)</span>
        </label>

        <label className={styles.checkboxItem}>
          <input
            type="checkbox"
            checked={form.has_elderly}
            onChange={(e) => onChange('has_elderly', e.target.checked)}
          />
          <span>Older adults (60+)</span>
        </label>

        <label className={styles.checkboxItem}>
          <input
            type="checkbox"
            checked={form.has_breathing_sensitivity}
            onChange={(e) => onChange('has_breathing_sensitivity', e.target.checked)}
          />
          <span>
            Anyone sensitive to polluted air (for example, with asthma or respiratory sensitivity)
          </span>
        </label>
      </div>

      <div className={styles.privacyNote} role="note">
        <strong>Privacy note:</strong> We never store medical records, diagnoses, or your exact
        street address.
      </div>
    </div>
  );
}

