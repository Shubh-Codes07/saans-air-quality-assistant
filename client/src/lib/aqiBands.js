/**
 * Six-band AQI scale metadata.
 * Every band pairs color tokens with a clear text label and an icon
 * so AQI levels are never conveyed by color alone (WCAG 2.1 AA).
 */
export const AQI_BANDS = {
  good: {
    key: 'good',
    label: 'Good',
    icon: '🟢',
    symbol: '✓',
    fgVar: '--aqi-good-fg',
    bgVar: '--aqi-good-bg',
    borderVar: '--aqi-good-border',
  },
  moderate: {
    key: 'moderate',
    label: 'Moderate',
    icon: '🟡',
    symbol: '○',
    fgVar: '--aqi-moderate-fg',
    bgVar: '--aqi-moderate-bg',
    borderVar: '--aqi-moderate-border',
  },
  sensitive: {
    key: 'sensitive',
    label: 'Unhealthy for Sensitive Groups',
    icon: '🟠',
    symbol: '▲',
    fgVar: '--aqi-sensitive-fg',
    bgVar: '--aqi-sensitive-bg',
    borderVar: '--aqi-sensitive-border',
  },
  unhealthy: {
    key: 'unhealthy',
    label: 'Unhealthy',
    icon: '🔴',
    symbol: '◆',
    fgVar: '--aqi-unhealthy-fg',
    bgVar: '--aqi-unhealthy-bg',
    borderVar: '--aqi-unhealthy-border',
  },
  very_unhealthy: {
    key: 'very_unhealthy',
    label: 'Very Unhealthy',
    icon: '🟣',
    symbol: '⬢',
    fgVar: '--aqi-very-unhealthy-fg',
    bgVar: '--aqi-very-unhealthy-bg',
    borderVar: '--aqi-very-unhealthy-border',
  },
  hazardous: {
    key: 'hazardous',
    label: 'Hazardous',
    icon: '🟤',
    symbol: '⚠',
    fgVar: '--aqi-hazardous-fg',
    bgVar: '--aqi-hazardous-bg',
    borderVar: '--aqi-hazardous-border',
  },
};

