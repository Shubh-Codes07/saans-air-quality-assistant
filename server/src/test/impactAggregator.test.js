import { describe, it, expect } from 'vitest';
import { aggregateWeeklyImpact } from '../../../shared/impactAggregator.js';

describe('impactAggregator', () => {
  it('returns zeroed summary for empty dates map', () => {
    const res = aggregateWeeklyImpact({}, '2026-11-29');
    expect(res.totalCompletions).toBe(0);
    expect(res.streakDays).toBe(0);
    expect(res.days).toHaveLength(7);
    expect(res.cost).toEqual({ savedMin: 0, savedMax: 0, spentMin: 0, spentMax: 0 });
    expect(res.completedActions).toEqual([]);
  });

  it('aggregates mixed periods (day, month, one_time), computes streak, and preserves min <= max', () => {
    const res = aggregateWeeklyImpact(
      {
        '2026-11-27': ['swap_to_public_transport_or_carpool'],
        '2026-11-28': ['work_from_home_severe_days', 'wet_mop_damp_dust'],
        '2026-11-29': ['work_from_home_severe_days', 'wear_n95_respirator'],
      },
      '2026-11-29',
    );

    expect(res.totalCompletions).toBe(5);
    expect(res.streakDays).toBe(3);
    expect(res.cost.savedMin).toBeLessThanOrEqual(res.cost.savedMax);
    expect(res.cost.spentMin).toBeLessThanOrEqual(res.cost.spentMax);
    // work_from_home_severe_days (2 days * 100..350) + public_transport (800/4.33 .. 2500/4.33)
    expect(res.cost.savedMin).toBeGreaterThan(300);
    expect(res.healthGroups.high.length).toBeGreaterThanOrEqual(2);
    expect(res.assumptions.length).toBeGreaterThan(0);
  });
});

