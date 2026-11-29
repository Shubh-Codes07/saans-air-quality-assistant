import {
  COMMUTE_OPTIONS,
  COOKING_OPTIONS,
  HEATING_OPTIONS,
  HOME_OPTIONS,
  LANGUAGE_OPTIONS,
  labelFor,
} from './setupConstants';
import styles from '../Setup.module.css';

export default function SetupReviewStep({ form, submitError }) {
  return (
    <div className={styles.stepBody}>
      <dl className={styles.reviewList}>
        <div className={styles.reviewRow}>
          <dt>Location</dt>
          <dd>
            {form.city_name}
            {form.country ? `, ${form.country}` : ''} ({form.timezone})
          </dd>
        </div>
        <div className={styles.reviewRow}>
          <dt>Household sensitivity</dt>
          <dd>
            {[
              form.has_children && 'Children',
              form.has_elderly && 'Older adults (60+)',
              form.has_breathing_sensitivity && 'Breathing sensitivity',
            ]
              .filter(Boolean)
              .join(', ') || 'Standard household'}
          </dd>
        </div>
        <div className={styles.reviewRow}>
          <dt>Commute</dt>
          <dd>{labelFor(COMMUTE_OPTIONS, form.commute_mode)}</dd>
        </div>
        <div className={styles.reviewRow}>
          <dt>Cooking &amp; heating</dt>
          <dd>
            {labelFor(COOKING_OPTIONS, form.cooking_fuel)} ·{' '}
            {labelFor(HEATING_OPTIONS, form.heating_method)}
          </dd>
        </div>
        <div className={styles.reviewRow}>
          <dt>Home &amp; purifier</dt>
          <dd>
            {labelFor(HOME_OPTIONS, form.home_type)} ·{' '}
            {form.has_air_purifier ? 'Has purifier' : 'No purifier'}
          </dd>
        </div>
        <div className={styles.reviewRow}>
          <dt>Plan language</dt>
          <dd>{labelFor(LANGUAGE_OPTIONS, form.preferred_language)}</dd>
        </div>
      </dl>

      {submitError && (
        <div className={styles.submitError} role="alert">
          {submitError}
        </div>
      )}
    </div>
  );
}

