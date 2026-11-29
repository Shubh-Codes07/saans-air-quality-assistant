import { Select } from '../../components/ui';
import {
  COMMUTE_OPTIONS,
  COOKING_OPTIONS,
  HEATING_OPTIONS,
  HOME_OPTIONS,
  LANGUAGE_OPTIONS,
} from './setupConstants';
import styles from '../Setup.module.css';

export default function SetupLifestyleStep({ form, errors, onChange }) {
  return (
    <div className={styles.stepBody}>
      <Select
        id="commute-mode"
        label="Primary commute mode"
        options={COMMUTE_OPTIONS}
        value={form.commute_mode}
        onChange={(e) => onChange('commute_mode', e.target.value)}
        error={errors.commute_mode}
      />

      <Select
        id="cooking-fuel"
        label="Primary cooking fuel"
        options={COOKING_OPTIONS}
        value={form.cooking_fuel}
        onChange={(e) => onChange('cooking_fuel', e.target.value)}
        error={errors.cooking_fuel}
      />

      <Select
        id="heating-method"
        label="Indoor heating method"
        options={HEATING_OPTIONS}
        value={form.heating_method}
        onChange={(e) => onChange('heating_method', e.target.value)}
        error={errors.heating_method}
      />

      <Select
        id="home-type"
        label="Home type"
        options={HOME_OPTIONS}
        value={form.home_type}
        onChange={(e) => onChange('home_type', e.target.value)}
        error={errors.home_type}
      />

      <label className={styles.checkboxItem}>
        <input
          type="checkbox"
          checked={form.has_air_purifier}
          onChange={(e) => onChange('has_air_purifier', e.target.checked)}
        />
        <span>We have a HEPA air purifier at home</span>
      </label>

      <Select
        id="preferred-language"
        label="Preferred language for AI plans"
        options={LANGUAGE_OPTIONS}
        value={form.preferred_language}
        onChange={(e) => onChange('preferred_language', e.target.value)}
        error={errors.preferred_language}
      />
    </div>
  );
}

