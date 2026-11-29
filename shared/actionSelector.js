import { classifyAqi } from './airRules.js';
import { ACTION_CATALOG } from './actionCatalog.js';

/** Category selection limits per daily plan. */
const CATEGORY_LIMITS = {
  routines: 4,
  indoor: 4,
  swaps: 3,
};

/**
 * Checks whether a catalog item's declarative applies_when rules match the household & AQI band.
 *
 * @param {Object} item - Catalog entry
 * @param {Object} household - Household profile
 * @param {string} aqiBand - Current/peak US AQI band key
 * @returns {{ matches: boolean, bonusScore: number }}
 */
function evaluateItemMatch(item, household, aqiBand) {
  const rules = item.applies_when || {};
  let bonusScore = 0;

  if (Array.isArray(rules.aqi_bands) && rules.aqi_bands.length > 0) {
    if (!rules.aqi_bands.includes(aqiBand)) {
      return { matches: false, bonusScore: 0 };
    }
    bonusScore += 5;
  }

  if (rules.has_children === true) {
    if (!household?.has_children) return { matches: false, bonusScore: 0 };
    bonusScore += 15;
  }

  if (rules.has_elderly === true) {
    if (!household?.has_elderly) return { matches: false, bonusScore: 0 };
    bonusScore += 12;
  }

  if (rules.has_breathing_sensitivity === true) {
    if (!household?.has_breathing_sensitivity) return { matches: false, bonusScore: 0 };
    bonusScore += 15;
  }

  if (Array.isArray(rules.commute_mode) && rules.commute_mode.length > 0) {
    if (!rules.commute_mode.includes(household?.commute_mode)) {
      return { matches: false, bonusScore: 0 };
    }
    bonusScore += 8;
  }

  if (Array.isArray(rules.cooking_fuel) && rules.cooking_fuel.length > 0) {
    if (!rules.cooking_fuel.includes(household?.cooking_fuel)) {
      return { matches: false, bonusScore: 0 };
    }
    bonusScore += 12;
  }

  if (Array.isArray(rules.heating_method) && rules.heating_method.length > 0) {
    if (!rules.heating_method.includes(household?.heating_method)) {
      return { matches: false, bonusScore: 0 };
    }
    bonusScore += 12;
  }

  if (typeof rules.has_air_purifier === 'boolean') {
    if (Boolean(household?.has_air_purifier) !== rules.has_air_purifier) {
      return { matches: false, bonusScore: 0 };
    }
    bonusScore += 10;
  }

  if (Array.isArray(rules.home_type) && rules.home_type.length > 0) {
    if (!rules.home_type.includes(household?.home_type)) {
      return { matches: false, bonusScore: 0 };
    }
    bonusScore += 4;
  }

  return { matches: true, bonusScore };
}

/**
 * Formats an engine window result into a concise "When" string for a recommendation card.
 *
 * @param {Object|undefined} windowResult
 * @returns {string|null}
 */
function formatWhenText(windowResult) {
  if (!windowResult) return null;
  if (windowResult.hasSafeWindow && windowResult.safeWindows?.length > 0) {
    const w = windowResult.safeWindows[0];
    return `Best window: ${w.startLabel}–${w.endLabel} (avg AQI ${w.avgAqi})`;
  }
  return windowResult.message || 'No safe window today under your household thresholds.';
}

/**
 * Pure deterministic selector returning tailored actions per category
 * (4 routines, 4 indoor, 3 swaps) plus top_3 for today.
 * All impact numbers and assumptions come exclusively from ACTION_CATALOG.
 *
 * @param {import('./types.js').Household} household - Coarse household profile
 * @param {Object|null} summary - Output from summarizeDay
 * @param {Object|null} windows - Map of activity -> findSafeWindows result
 * @returns {{
 *   aqiBand: string,
 *   routines: import('./types.js').ActionCatalogEntry[],
 *   indoor: import('./types.js').ActionCatalogEntry[],
 *   swaps: import('./types.js').ActionCatalogEntry[],
 *   allSelected: import('./types.js').ActionCatalogEntry[],
 *   top_3: import('./types.js').ActionCatalogEntry[]
 * }}
 */
export function selectActions(household, summary, windows) {
  const cls = classifyAqi(summary?.peakAqi);
  const aqiBand = cls.band === 'unknown' ? 'moderate' : cls.band;

  const scored = [];
  for (const item of ACTION_CATALOG) {
    const { matches, bonusScore } = evaluateItemMatch(item, household, aqiBand);
    if (!matches) continue;

    const whenText = item.window_activity ? formatWhenText(windows?.[item.window_activity]) : null;
    scored.push({
      ...item,
      when_text: whenText,
      _score: item.priority_weight + bonusScore,
    });
  }

  scored.sort((a, b) => b._score - a._score);

  const pickCategory = (cat) =>
    scored
      .filter((i) => i.category === cat)
      .slice(0, CATEGORY_LIMITS[cat] || 3)
      .map(({ _score, ...rest }) => rest);

  const routines = pickCategory('routines');
  const indoor = pickCategory('indoor');
  const swaps = pickCategory('swaps');

  const allSelected = [...routines, ...indoor, ...swaps];
  const top3Pool = scored
    .filter((i) => allSelected.some((s) => s.key === i.key))
    .slice(0, 3)
    .map(({ _score, ...rest }) => rest);

  return {
    aqiBand,
    routines,
    indoor,
    swaps,
    allSelected,
    top_3: top3Pool,
  };
}

