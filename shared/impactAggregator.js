import { ACTION_CATALOG_BY_KEY } from './actionCatalog.js';

/** Average weeks per month used to prorate monthly cost estimates to a 7-day window. */
const WEEKS_PER_MONTH = 4.33;

/**
 * Converts a catalog item's cost_inr range to a weekly estimate.
 * - 'day': multiplied by completionCount in the week
 * - 'month': prorated to 1 week (divided by 4.33, counted once per unique habit)
 * - 'one_time': counted once per unique habit
 *
 * @param {Object} cost
 * @param {number} completionCount
 * @returns {{ min: number, max: number }}
 */
function toWeeklyCost(cost, completionCount) {
  if (!cost || cost.kind === 'free') return { min: 0, max: 0 };
  const rawMin = Number(cost.min) || 0;
  const rawMax = Number(cost.max) || 0;

  if (cost.period === 'day') {
    return {
      min: Math.round(rawMin * completionCount),
      max: Math.round(rawMax * completionCount),
    };
  }
  if (cost.period === 'month') {
    return {
      min: Math.round(rawMin / WEEKS_PER_MONTH),
      max: Math.round(rawMax / WEEKS_PER_MONTH),
    };
  }
  return {
    min: Math.round(rawMin),
    max: Math.round(rawMax),
  };
}

/**
 * Aggregates the last 7 days of completed actions using ONLY catalog impact data.
 * Pure function — no AI, no network.
 *
 * @param {Record<string, string[]>} datesMap - Map of YYYY-MM-DD -> array of action_key
 * @param {string} [todayDate] - YYYY-MM-DD anchor date (defaults to today UTC)
 * @returns {Object}
 */
export function aggregateWeeklyImpact(datesMap = {}, todayDate) {
  const anchor = todayDate || new Date().toISOString().slice(0, 10);
  const anchorMs = Date.parse(`${anchor}T00:00:00Z`);

  const days = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(anchorMs - offset * 86400000).toISOString().slice(0, 10);
    const keys = Array.isArray(datesMap[d]) ? [...new Set(datesMap[d])] : [];
    days.push({ date: d, count: keys.length, keys });
  }

  let totalCompletions = 0;
  const countsByKey = new Map();
  for (const day of days) {
    totalCompletions += day.count;
    for (const key of day.keys) {
      countsByKey.set(key, (countsByKey.get(key) || 0) + 1);
    }
  }

  // Consecutive days ending on todayDate with >= 1 action
  let streakDays = 0;
  for (let i = days.length - 1; i >= 0; i -= 1) {
    if (days[i].count > 0) {
      streakDays += 1;
    } else {
      break;
    }
  }

  let savedMin = 0;
  let savedMax = 0;
  let spentMin = 0;
  let spentMax = 0;

  const healthGroups = { high: [], moderate: [], low: [] };
  const emissionsGroups = { high: [], moderate: [], low: [], none: [] };
  const assumptionsSet = new Set();
  const completedActions = [];

  for (const [key, count] of countsByKey.entries()) {
    const item = ACTION_CATALOG_BY_KEY[key];
    if (!item) continue;

    completedActions.push({
      key,
      title_en: item.title_en,
      category: item.category,
      count,
      impact: item.impact,
    });

    const weekly = toWeeklyCost(item.impact.cost_inr, count);
    if (item.impact.cost_inr.kind === 'saves') {
      savedMin += weekly.min;
      savedMax += weekly.max;
    } else if (item.impact.cost_inr.kind === 'costs') {
      spentMin += weekly.min;
      spentMax += weekly.max;
    }

    const hLevel = item.impact.health?.level || 'low';
    if (healthGroups[hLevel]) {
      healthGroups[hLevel].push(item.title_en);
    }

    const eLevel = item.impact.emissions?.level || 'none';
    if (emissionsGroups[eLevel]) {
      emissionsGroups[eLevel].push(item.title_en);
    }

    for (const a of item.impact.assumptions || []) {
      assumptionsSet.add(a);
    }
  }

  if (completedActions.length > 0) {
    assumptionsSet.add(
      'Weekly cost estimates convert monthly ranges by dividing by 4.33 and multiply daily ranges by the days completed this week.',
    );
  }

  return {
    days,
    totalCompletions,
    streakDays,
    completedActions,
    cost: {
      savedMin: Math.min(savedMin, savedMax),
      savedMax: Math.max(savedMin, savedMax),
      spentMin: Math.min(spentMin, spentMax),
      spentMax: Math.max(spentMin, spentMax),
    },
    healthGroups,
    emissionsGroups,
    assumptions: [...assumptionsSet],
  };
}

