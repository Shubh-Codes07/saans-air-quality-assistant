import { describe, it, expect } from 'vitest';
import {
  formatHourLabel12h,
  formatWindowRange,
  formatFetchedAt,
  mergeAdjacentHours,
} from '../lib/dateFormat';

describe('dateFormat helpers', () => {
  it('formats 24h hours and ISO timestamps into 12-hour labels', () => {
    expect(formatHourLabel12h(0)).toBe('12 AM');
    expect(formatHourLabel12h('06:00')).toBe('6 AM');
    expect(formatHourLabel12h('2026-11-28T12:00')).toBe('12 PM');
    expect(formatHourLabel12h('2026-11-28T15:00')).toBe('3 PM');
    expect(formatHourLabel12h('23:00')).toBe('11 PM');
  });

  it('formats window ranges cleanly', () => {
    expect(formatWindowRange('06:00', '09:00')).toBe('6 AM to 9 AM');
    expect(formatWindowRange('22:00', '01:00')).toBe('10 PM to 1 AM');
  });

  it('formats fetchedAt timestamps in the household timezone', () => {
    const formatted = formatFetchedAt('2026-11-28T10:30:00Z', 'Asia/Kolkata');
    expect(formatted).not.toBe('Unavailable');
    expect(formatFetchedAt(null)).toBe('Unavailable');
  });

  it('merges adjacent hours into contiguous ranges', () => {
    const ranges = mergeAdjacentHours([
      { time: '2026-11-28T06:00', aqi: 45 },
      { time: '2026-11-28T07:00', aqi: 48 },
      { time: '2026-11-28T11:00', aqi: 55 },
    ]);
    expect(ranges).toHaveLength(2);
    expect(ranges[0].startLabel).toBe('6 AM');
    expect(ranges[0].endLabel).toBe('8 AM');
    expect(ranges[0].count).toBe(2);
    expect(ranges[1].startLabel).toBe('11 AM');
    expect(ranges[1].endLabel).toBe('12 PM');
  });
});

