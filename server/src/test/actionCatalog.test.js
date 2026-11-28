import { describe, it, expect } from 'vitest';
import { ACTION_CATALOG, selectActions } from '../../../shared/actionCatalog.js';

const VALID_CATEGORIES = ['routines', 'indoor', 'swaps'];
const VALID_EFFORTS = ['free', 'low', 'medium'];
const VALID_LEVELS = ['none', 'low', 'moderate', 'high'];
const VALID_COST_KINDS = ['saves', 'costs', 'free'];
const VALID_PERIODS = ['day', 'month', 'one_time'];

describe('ACTION_CATALOG & selectActions', () => {
  it('every catalog entry has valid schema, unique keys, and min <= max cost ranges', () => {
    const seenKeys = new Set();
    expect(ACTION_CATALOG.length).toBeGreaterThanOrEqual(20);

    for (const item of ACTION_CATALOG) {
      expect(seenKeys.has(item.key)).toBe(false);
      seenKeys.add(item.key);

      expect(VALID_CATEGORIES).toContain(item.category);
      expect(VALID_EFFORTS).toContain(item.effort);
      expect(item.title_en.length).toBeGreaterThan(3);
      expect(item.action_en.length).toBeGreaterThan(10);
      expect(item.why_it_helps_en.length).toBeGreaterThan(10);
      expect(typeof item.priority_weight).toBe('number');

      expect(VALID_LEVELS).toContain(item.impact.health.level);
      expect(item.impact.health.summary_en.length).toBeGreaterThan(5);

      expect(VALID_COST_KINDS).toContain(item.impact.cost_inr.kind);
      expect(VALID_PERIODS).toContain(item.impact.cost_inr.period);
      expect(item.impact.cost_inr.min).toBeLessThanOrEqual(item.impact.cost_inr.max);

      expect(VALID_LEVELS).toContain(item.impact.emissions.level);
      expect(['lower', 'neutral']).toContain(item.impact.emissions.direction);
      expect(Array.isArray(item.impact.assumptions)).toBe(true);
      expect(item.impact.assumptions.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('tailors actions for biomass cooking, children, and no purifier on an unhealthy day', () => {
    const household = {
      has_children: true,
      has_elderly: false,
      has_breathing_sensitivity: false,
      commute_mode: 'two_wheeler',
      cooking_fuel: 'firewood_or_biomass',
      heating_method: 'none',
      has_air_purifier: false,
      home_type: 'independent_house',
    };
    const summary = { peakAqi: 180 };
    const windows = {
      kids_outdoor_play: { hasSafeWindow: false, message: 'No safe window today.' },
    };

    const selected = selectActions(household, summary, windows);

    expect(selected.routines).toHaveLength(4);
    expect(selected.indoor).toHaveLength(4);
    expect(selected.swaps).toHaveLength(3);
    expect(selected.top_3).toHaveLength(3);

    expect(selected.routines.some((i) => i.key === 'kids_play_safe_window')).toBe(true);
    expect(selected.indoor.some((i) => i.key === 'diy_box_fan_filter_purifier')).toBe(true);
    expect(selected.swaps.some((i) => i.key === 'swap_biomass_cooking_to_clean_fuel')).toBe(true);
  });

  it('selects lighter actions on a Good AQI day and optimizes purifier if owned', () => {
    const household = {
      has_children: false,
      has_elderly: false,
      has_breathing_sensitivity: false,
      commute_mode: 'car',
      cooking_fuel: 'lpg',
      heating_method: 'none',
      has_air_purifier: true,
      home_type: 'apartment',
    };
    const summary = { peakAqi: 35 };

    const selected = selectActions(household, summary, {});
    expect(selected.aqiBand).toBe('good');
    expect(selected.routines.some((i) => i.key === 'move_exercise_indoors')).toBe(false);
    expect(selected.indoor.some((i) => i.key === 'diy_box_fan_filter_purifier')).toBe(false);
    expect(selected.indoor.some((i) => i.key === 'optimize_hepa_purifier')).toBe(true);
    expect(selected.swaps.some((i) => i.key === 'walk_or_cycle_short_trips')).toBe(true);
  });
});

