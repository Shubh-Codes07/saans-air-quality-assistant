/**
 * Deterministic Air Quality Risk Engine for Saans.
 * Pure functions only — no network calls, no side effects.
 *
 * Note: Readings are modeled estimates on the US AQI scale (0–500+)
 * and may differ from local ground monitoring stations such as CPCB.
 */

export const AQI_BANDS_META = [
  {
    band: 'good',
    min: 0,
    max: 50,
    label: 'Good',
    meaning: 'Air quality is satisfactory with little or no risk.',
  },
  {
    band: 'moderate',
    min: 51,
    max: 100,
    label: 'Moderate',
    meaning: 'Acceptable air quality; unusually sensitive people may notice mild discomfort.',
  },
  {
    band: 'sensitive',
    min: 101,
    max: 150,
    label: 'Unhealthy for Sensitive Groups',
    meaning: 'Children, elders, and people with breathing sensitivity may be affected.',
  },
  {
    band: 'unhealthy',
    min: 151,
    max: 200,
    label: 'Unhealthy',
    meaning: 'Everyone may begin to experience health effects; sensitive groups face greater risk.',
  },
  {
    band: 'very_unhealthy',
    min: 201,
    max: 300,
    label: 'Very Unhealthy',
    meaning: 'Health alert: everyone is more likely to be affected; limit outdoor exertion.',
  },
  {
    band: 'hazardous',
    min: 301,
    max: Infinity,
    label: 'Hazardous',
    meaning: 'Emergency conditions: avoid outdoor exposure and keep indoor air as clean as possible.',
  },
];

/**
 * Health guideline reference levels (in µg/m³) used to rank the most elevated pollutant.
 */
const POLLUTANT_GUIDELINES = [
  { key: 'pm2_5', aliases: ['pm2_5'], label: 'PM2.5', unit: 'µg/m³', guideline: 15 },
  { key: 'pm10', aliases: ['pm10'], label: 'PM10', unit: 'µg/m³', guideline: 45 },
  { key: 'no2', aliases: ['no2', 'nitrogen_dioxide'], label: 'NO₂', unit: 'µg/m³', guideline: 25 },
  { key: 'so2', aliases: ['so2', 'sulphur_dioxide'], label: 'SO₂', unit: 'µg/m³', guideline: 40 },
  { key: 'o3', aliases: ['o3', 'ozone'], label: 'O₃', unit: 'µg/m³', guideline: 100 },
  { key: 'co', aliases: ['co', 'carbon_monoxide'], label: 'CO', unit: 'µg/m³', guideline: 4000 },
];

export const ACTIVITIES = ['outdoor_exercise', 'commute', 'kids_outdoor_play', 'ventilation'];

/** Local hour range (08:00–18:00) preferred for natural ventilation windows. */
const DAYTIME_START_HOUR = 8;
const DAYTIME_END_HOUR = 18;

/** Minimum valid hourly readings required to compute a half-day AQI trend. */
const MIN_HOURS_FOR_TREND = 4;

/** Minimum AQI point shift between half-day averages to classify as improving or worsening. */
const TREND_DELTA_THRESHOLD = 10;

/**
 * Max effective band index (0=good .. 5=hazardous) considered acceptable for each activity.
 */
const ACTIVITY_MAX_EFFECTIVE_BAND = {
  outdoor_exercise: 1, // effective good or moderate
  kids_outdoor_play: 1, // effective good or moderate
  commute: 2, // effective good, moderate, or sensitive
  ventilation: 2, // effective good, moderate, or sensitive (prefers daytime lowest AQI)
};

const ACTIVITY_LABELS = {
  outdoor_exercise: 'outdoor exercise',
  commute: 'commuting',
  kids_outdoor_play: "children's outdoor play",
  ventilation: 'natural ventilation',
};

/**
 * Classifies a US AQI numeric value into one of the six standard bands.
 *
 * @param {number|null|undefined} aqi
 * @returns {{ band: string, index: number, label: string, meaning: string }}
 */
export function classifyAqi(aqi) {
  if (aqi === null || aqi === undefined || !Number.isFinite(Number(aqi))) {
    return {
      band: 'unknown',
      index: -1,
      label: 'Unavailable',
      meaning: 'Air quality reading is currently unavailable.',
    };
  }

  const numeric = Math.max(0, Math.round(Number(aqi)));
  for (let i = 0; i < AQI_BANDS_META.length; i += 1) {
    const meta = AQI_BANDS_META[i];
    if (numeric >= meta.min && numeric <= meta.max) {
      return {
        band: meta.band,
        index: i,
        label: meta.label,
        meaning: meta.meaning,
      };
    }
  }

  const last = AQI_BANDS_META[AQI_BANDS_META.length - 1];
  return {
    band: last.band,
    index: AQI_BANDS_META.length - 1,
    label: last.label,
    meaning: last.meaning,
  };
}

/**
 * Determines whether a household requires stricter sensitive-group thresholds.
 *
 * @param {Object} household
 * @returns {'standard' | 'sensitive'}
 */
export function householdSensitivity(household) {
  if (
    household?.has_children ||
    household?.has_elderly ||
    household?.has_breathing_sensitivity
  ) {
    return 'sensitive';
  }
  return 'standard';
}

/**
 * Computes the effective band index for a household (sensitive households shift one band stricter).
 *
 * @param {number} aqi
 * @param {Object} household
 * @returns {{ raw: ReturnType<typeof classifyAqi>, effectiveIndex: number, effectiveBand: string }}
 */
function getEffectiveClassification(aqi, household) {
  const raw = classifyAqi(aqi);
  if (raw.index < 0) {
    return { raw, effectiveIndex: -1, effectiveBand: 'unknown' };
  }
  const shift = householdSensitivity(household) === 'sensitive' ? 1 : 0;
  const effectiveIndex = Math.min(AQI_BANDS_META.length - 1, raw.index + shift);
  return {
    raw,
    effectiveIndex,
    effectiveBand: AQI_BANDS_META[effectiveIndex].band,
  };
}

/**
 * Identifies which pollutant in an hour reading is most elevated relative to its health guideline.
 *
 * @param {Object|null|undefined} hour
 * @returns {{ key: string, label: string, value: number, unit: string, guideline: number, ratio: number } | null}
 */
export function dominantPollutant(hour) {
  if (!hour || typeof hour !== 'object') return null;

  let best = null;
  for (const def of POLLUTANT_GUIDELINES) {
    let val = null;
    for (const alias of def.aliases) {
      if (hour[alias] !== null && hour[alias] !== undefined && Number.isFinite(Number(hour[alias]))) {
        val = Number(hour[alias]);
        break;
      }
    }
    if (val === null || val < 0) continue;

    const ratio = Number((val / def.guideline).toFixed(2));
    if (!best || ratio > best.ratio) {
      best = {
        key: def.key,
        label: def.label,
        value: val,
        unit: def.unit,
        guideline: def.guideline,
        ratio,
      };
    }
  }

  return best;
}

/**
 * Extracts local hour (0-23) and YYYY-MM-DD date from an ISO-like local timestamp string.
 *
 * @param {string} timeStr
 * @returns {{ date: string, hour: number }}
 */
function parseLocalTimeParts(timeStr) {
  const str = String(timeStr || '');
  const [datePart = '', timePart = '00:00'] = str.split('T');
  const hourNum = Number(timePart.split(':')[0]);
  return {
    date: datePart,
    hour: Number.isFinite(hourNum) ? hourNum : 0,
  };
}

/**
 * Formats an hour index (0-23) as HH:00.
 *
 * @param {number} hour
 * @returns {string}
 */
function formatHourLabel(hour) {
  const normalized = ((hour % 24) + 24) % 24;
  return `${String(normalized).padStart(2, '0')}:00`;
}

/**
 * Groups contiguous hour entries into window objects.
 *
 * @param {Array<{ index: number, time: string, aqi: number }>} items
 * @returns {Array<Object>}
 */
function groupContiguousHours(items) {
  if (!items.length) return [];

  const groups = [];
  let current = [items[0]];

  for (let i = 1; i < items.length; i += 1) {
    if (items[i].index === items[i - 1].index + 1) {
      current.push(items[i]);
    } else {
      groups.push(current);
      current = [items[i]];
    }
  }
  groups.push(current);

  return groups.map((group) => {
    const first = group[0];
    const last = group[group.length - 1];
    const startParts = parseLocalTimeParts(first.time);
    const endParts = parseLocalTimeParts(last.time);
    const aqis = group.map((g) => g.aqi);
    const avgAqi = Math.round(aqis.reduce((sum, v) => sum + v, 0) / aqis.length);
    const minAqi = Math.min(...aqis);
    const maxAqi = Math.max(...aqis);
    const hasDaytimeHour = group.some((g) => {
      const { hour } = parseLocalTimeParts(g.time);
      return hour >= DAYTIME_START_HOUR && hour <= DAYTIME_END_HOUR;
    });

    return {
      startTime: first.time,
      endTime: last.time,
      startLabel: formatHourLabel(startParts.hour),
      endLabel: formatHourLabel(endParts.hour + 1),
      hoursCount: group.length,
      avgAqi,
      minAqi,
      maxAqi,
      crossesMidnight: startParts.date !== endParts.date,
      isDaytime: hasDaytimeHour,
    };
  });
}

/**
 * Extracts up to 24 valid hourly readings with finite numeric AQI values,
 * preserving each entry's original horizon index so null gaps break contiguous windows.
 *
 * @param {Array<Object>} hourly
 * @returns {Array<{ hour: Object, index: number }>}
 */
function getValidHorizonHours(hourly) {
  const horizon = Array.isArray(hourly) ? hourly.slice(0, 24) : [];
  const valid = [];
  horizon.forEach((h, index) => {
    if (h && h.aqi !== null && h.aqi !== undefined && Number.isFinite(Number(h.aqi))) {
      valid.push({ hour: h, index });
    }
  });
  return valid;
}

/**
 * Finds acceptable and avoid time windows within the next 24 hours for a given activity.
 *
 * @param {import('./types.js').HourlyAir[]} hourly - Hourly air forecast array (local time)
 * @param {import('./types.js').Household} household - Household profile
 * @param {'outdoor_exercise'|'commute'|'kids_outdoor_play'|'ventilation'} activity
 * @returns {{
 *   activity: string,
 *   hasSafeWindow: boolean,
 *   safeWindows: Array<Object>,
 *   avoidWindows: Array<Object>,
 *   message: string
 * }}
 */
export function findSafeWindows(hourly, household, activity = 'commute') {
  const maxBandIndex = ACTIVITY_MAX_EFFECTIVE_BAND[activity] ?? 2;
  const validHours = getValidHorizonHours(hourly).map(({ hour: h, index }) => {
    const numericAqi = Math.max(0, Number(h.aqi));
    const { effectiveIndex } = getEffectiveClassification(numericAqi, household);
    return { index, time: h.time, aqi: numericAqi, effectiveIndex };
  });

  if (validHours.length === 0) {
    return {
      activity,
      hasSafeWindow: false,
      safeWindows: [],
      avoidWindows: [],
      message: `No hourly air readings available for ${ACTIVITY_LABELS[activity] || activity}.`,
    };
  }

  const safeHours = validHours.filter((h) => h.effectiveIndex <= maxBandIndex);
  const avoidHours = validHours.filter((h) => h.effectiveIndex > maxBandIndex);

  const safeWindows = groupContiguousHours(safeHours).sort((a, b) => {
    if (activity === 'ventilation' && a.isDaytime !== b.isDaytime) {
      return a.isDaytime ? -1 : 1;
    }
    if (a.avgAqi !== b.avgAqi) return a.avgAqi - b.avgAqi;
    return b.hoursCount - a.hoursCount;
  });

  const avoidWindows = groupContiguousHours(avoidHours).sort((a, b) => {
    if (b.avgAqi !== a.avgAqi) return b.avgAqi - a.avgAqi;
    return b.hoursCount - a.hoursCount;
  });

  if (safeWindows.length === 0) {
    return {
      activity,
      hasSafeWindow: false,
      safeWindows: [],
      avoidWindows,
      message: `No safe window today for ${ACTIVITY_LABELS[activity] || activity} under your household thresholds.`,
    };
  }

  const best = safeWindows[0];
  return {
    activity,
    hasSafeWindow: true,
    safeWindows,
    avoidWindows,
    message: `Best window for ${ACTIVITY_LABELS[activity] || activity}: ${best.startLabel}–${best.endLabel} (avg AQI ${best.avgAqi}).`,
  };
}

/**
 * Summarizes the next 24 hours of air quality for a household.
 *
 * @param {Array<Object>} hourly
 * @param {Object} household
 * @returns {{
 *   available: boolean,
 *   sensitivity: 'standard' | 'sensitive',
 *   peakAqi: number | null,
 *   peakHour: string | null,
 *   bestWindow: Object | null,
 *   worstWindow: Object | null,
 *   trend: 'improving' | 'worsening' | 'steady',
 *   dominantPollutant: ReturnType<typeof dominantPollutant>,
 *   riskLevel: 'low' | 'moderate' | 'high' | 'severe',
 *   reason: string
 * }}
 */
export function summarizeDay(hourly, household) {
  const sensitivity = householdSensitivity(household);
  const valid = getValidHorizonHours(hourly).map(({ hour }) => hour);

  if (valid.length === 0) {
    return {
      available: false,
      sensitivity,
      peakAqi: null,
      peakHour: null,
      bestWindow: null,
      worstWindow: null,
      trend: 'steady',
      dominantPollutant: null,
      riskLevel: 'moderate',
      reason: 'Hourly air quality readings are unavailable for the next 24 hours.',
    };
  }

  let peakItem = valid[0];
  for (const item of valid) {
    if (Number(item.aqi) > Number(peakItem.aqi)) {
      peakItem = item;
    }
  }
  const peakAqi = Math.round(Number(peakItem.aqi));
  const peakParts = parseLocalTimeParts(peakItem.time);
  const peakHour = formatHourLabel(peakParts.hour);

  // Trend: compare first half vs second half of valid 24h readings
  /** @type {'improving' | 'worsening' | 'steady'} */
  let trend = 'steady';
  if (valid.length >= MIN_HOURS_FOR_TREND) {
    const mid = Math.floor(valid.length / 2);
    const firstAvg = valid.slice(0, mid).reduce((s, h) => s + Number(h.aqi), 0) / mid;
    const secondAvg =
      valid.slice(mid).reduce((s, h) => s + Number(h.aqi), 0) / (valid.length - mid);
    const diff = secondAvg - firstAvg;
    if (diff <= -TREND_DELTA_THRESHOLD) trend = 'improving';
    else if (diff >= TREND_DELTA_THRESHOLD) trend = 'worsening';
  }

  const dom = dominantPollutant(peakItem);
  const commuteResult = findSafeWindows(valid, household, 'commute');
  const bestWindow = commuteResult.safeWindows[0] || null;
  const worstWindow = commuteResult.avoidWindows[0] || null;

  const { effectiveIndex } = getEffectiveClassification(peakAqi, household);
  /** @type {'low' | 'moderate' | 'high' | 'severe'} */
  let riskLevel = 'low';
  if (effectiveIndex <= 0) riskLevel = 'low';
  else if (effectiveIndex === 1) riskLevel = 'moderate';
  else if (effectiveIndex <= 3) riskLevel = 'high';
  else riskLevel = 'severe';

  const domText = dom ? ` with ${dom.label} (${dom.value} ${dom.unit}) as the primary driver` : '';
  const sensitivityText =
    sensitivity === 'sensitive' ? ' (stricter thresholds applied for your household)' : '';
  const reason = `Peak US AQI reaches ${peakAqi} around ${peakHour}${domText}; air quality is ${trend}${sensitivityText}.`;

  return {
    available: true,
    sensitivity,
    peakAqi,
    peakHour,
    bestWindow,
    worstWindow,
    trend,
    dominantPollutant: dom,
    riskLevel,
    reason,
  };
}

/**
 * Evaluates the 24h day summary and safe/avoid windows for all standard activities.
 *
 * @param {Array<Object>} hourly
 * @param {Object} household
 * @returns {{ summary: ReturnType<typeof summarizeDay>, windows: Record<string, ReturnType<typeof findSafeWindows>> }}
 */
export function evaluateAirWindows(hourly, household) {
  const horizon = Array.isArray(hourly) ? hourly.slice(0, 24) : [];
  const summary = summarizeDay(horizon, household);
  const windows = {};
  for (const activity of ACTIVITIES) {
    windows[activity] = findSafeWindows(
      horizon,
      household,
      /** @type {'outdoor_exercise'|'commute'|'kids_outdoor_play'|'ventilation'} */ (activity),
    );
  }
  return { summary, windows };
}

