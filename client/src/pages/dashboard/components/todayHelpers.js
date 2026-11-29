import { classifyAqi } from '@shared/airRules';
import { AQI_BANDS } from '../../../lib/aqiBands';

export function getBandMeta(aqi) {
  const cls = classifyAqi(aqi);
  return {
    ...cls,
    ui: AQI_BANDS[cls.band] || {
      key: 'unknown',
      label: cls.label,
      icon: '⚪',
      symbol: '?',
      fgVar: '--color-text',
      bgVar: '--color-bg-alt',
      borderVar: '--color-border',
    },
  };
}

