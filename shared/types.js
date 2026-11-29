/**
 * Shared JSDoc type definitions for Saans.
 * Imported via JSDoc `@import` / `import('../shared/types.js')` for IDE and checkJs support.
 * Contains no runtime code.
 */

/**
 * @typedef {Object} Household
 * @property {string} id
 * @property {string} city_name
 * @property {string|null} [country]
 * @property {number} latitude
 * @property {number} longitude
 * @property {string} timezone
 * @property {boolean} has_children
 * @property {boolean} has_elderly
 * @property {boolean} has_breathing_sensitivity
 * @property {'walk'|'cycle'|'public_transport'|'two_wheeler'|'car'|'work_from_home'} commute_mode
 * @property {'lpg'|'png'|'induction'|'firewood_or_biomass'|'other'} cooking_fuel
 * @property {'none'|'electric'|'gas'|'biomass_or_coal'} heating_method
 * @property {boolean} has_air_purifier
 * @property {'apartment'|'independent_house'|'other'} home_type
 * @property {'en'|'hi'|'kn'} preferred_language
 * @property {string} [share_token]
 */

/**
 * @typedef {Object} HourlyAir
 * @property {string} time
 * @property {number|null} aqi
 * @property {number|null} pm2_5
 * @property {number|null} pm10
 * @property {number|null} no2
 * @property {number|null} so2
 * @property {number|null} co
 * @property {number|null} o3
 */

/**
 * @typedef {Object} AirSnapshot
 * @property {boolean} [available]
 * @property {string} source
 * @property {string} [fetchedAt]
 * @property {string} [timezone]
 * @property {HourlyAir} [current]
 * @property {HourlyAir[]} [hourly]
 */

/**
 * @typedef {Object} Impact
 * @property {{ level: 'low'|'moderate'|'high', summary_en: string }} health
 * @property {{ kind: 'saves'|'costs'|'free', min: number, max: number, period: 'day'|'month'|'one_time' }} cost_inr
 * @property {{ level: 'none'|'low'|'moderate'|'high', direction: 'lower'|'neutral', summary_en: string }} emissions
 * @property {string[]} assumptions
 */

/**
 * @typedef {Object} ActionCatalogEntry
 * @property {string} key
 * @property {'routines'|'indoor'|'swaps'} category
 * @property {string} title_en
 * @property {string} action_en
 * @property {string} why_it_helps_en
 * @property {'free'|'low'|'medium'} effort
 * @property {Object} applies_when
 * @property {'outdoor_exercise'|'commute'|'kids_outdoor_play'|'ventilation'} [window_activity]
 * @property {number} priority_weight
 * @property {Impact} impact
 */

/**
 * @typedef {Object} PlanItem
 * @property {string} key
 * @property {'routines'|'indoor'|'swaps'} category
 * @property {string} title
 * @property {string} action
 * @property {string} why_it_helps
 * @property {string} [personal_note]
 * @property {'free'|'low'|'medium'} effort
 * @property {string|null} [when_text]
 * @property {Impact} impact
 */

/**
 * @typedef {Object} DailyPlan
 * @property {string} headline
 * @property {string} summary
 * @property {string[]} top_3_keys
 * @property {PlanItem[]} routines
 * @property {PlanItem[]} indoor
 * @property {PlanItem[]} swaps
 * @property {'en'|'hi'|'kn'} language
 * @property {string|null} [language_note]
 * @property {'gemini'|'fallback'} [source]
 * @property {string} [created_at]
 * @property {string} [plan_date]
 */

export {};

