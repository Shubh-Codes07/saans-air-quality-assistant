/**
 * Curated, evidence-grounded action catalog for Saans.
 * ALL impact numbers, ranges, and assumptions live exclusively in the catalog modules.
 * All cost/emissions/health figures are conservative estimates, never medical advice.
 */
import { ROUTINES_ACTIONS } from './catalog/routines.js';
import { INDOOR_ACTIONS } from './catalog/indoor.js';
import { SWAPS_ACTIONS } from './catalog/swaps.js';

export const ACTION_CATALOG = [...ROUTINES_ACTIONS, ...INDOOR_ACTIONS, ...SWAPS_ACTIONS];

export const ACTION_CATALOG_BY_KEY = Object.fromEntries(
  ACTION_CATALOG.map((item) => [item.key, item]),
);

/**
 * Looks up a catalog action by its unique key.
 *
 * @param {string} key
 * @returns {Object | undefined}
 */
export function getActionByKey(key) {
  return ACTION_CATALOG_BY_KEY[key];
}

export { selectActions } from './actionSelector.js';
