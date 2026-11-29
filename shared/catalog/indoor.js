/**
 * Curated indoor air quality hack actions (8 items).
 */
export const INDOOR_ACTIONS = [
  {
    key: 'ventilate_best_window',
    category: 'indoor',
    title_en: 'Ventilate your home during the cleanest daytime window',
    action_en:
      'Open opposite windows for 20â€“30 minutes during the recommended ventilation window to flush stale indoor air.',
    why_it_helps_en:
      'Cross-ventilation during lower-AQI afternoon hours clears indoor COâ‚‚ and cooking fumes without inviting peak morning/night smog.',
    effort: 'free',
    applies_when: {
      aqi_bands: ['good', 'moderate', 'sensitive'],
    },
    window_activity: 'ventilation',
    priority_weight: 90,
    impact: {
      health: {
        level: 'moderate',
        summary_en: 'Reduces indoor pollutant buildup while avoiding peak outdoor smog.',
      },
      cost_inr: { kind: 'free', min: 0, max: 0, period: 'day' },
      emissions: {
        level: 'none',
        direction: 'neutral',
        summary_en: 'Zero energy or emissions cost.',
      },
      assumptions: [
        'Assumes cross-ventilation is possible for 20â€“30 minutes.',
      ],
    },
  },
  {
    key: 'seal_windows_peak_smog',
    category: 'indoor',
    title_en: 'Keep windows closed during the worst smog hours',
    action_en:
      'Shut exterior windows and balcony doors before evening inversion sets in and keep them closed through the avoid window.',
    why_it_helps_en:
      'Preventing high-PM2.5 outdoor air from streaming indoors keeps indoor particulate levels noticeably lower overnight.',
    effort: 'free',
    applies_when: {
      aqi_bands: ['sensitive', 'unhealthy', 'very_unhealthy', 'hazardous'],
    },
    window_activity: 'ventilation',
    priority_weight: 95,
    impact: {
      health: {
        level: 'high',
        summary_en: 'Limits overnight indoor PM2.5 infiltration during severe smog.',
      },
      cost_inr: { kind: 'free', min: 0, max: 0, period: 'day' },
      emissions: {
        level: 'none',
        direction: 'neutral',
        summary_en: 'Zero emissions impact.',
      },
      assumptions: [
        'Assumes outdoor AQI is higher than indoor baseline during peak hours.',
      ],
    },
  },
  {
    key: 'run_kitchen_exhaust_cooking',
    category: 'indoor',
    title_en: 'Run the kitchen exhaust or chimney while cooking',
    action_en:
      'Turn on your kitchen exhaust fan or chimney before lighting the stove and keep it running for 10 minutes after cooking, especially when frying.',
    why_it_helps_en:
      'Cookingâ€”especially high-heat frying and tadkaâ€”creates sharp indoor PM2.5 and NOâ‚‚ spikes that linger for hours.',
    effort: 'free',
    applies_when: {},
    priority_weight: 88,
    impact: {
      health: {
        level: 'high',
        summary_en: 'Captures indoor cooking smoke and NOâ‚‚ at the source.',
      },
      cost_inr: { kind: 'costs', min: 20, max: 60, period: 'month' },
      emissions: {
        level: 'none',
        direction: 'neutral',
        summary_en: 'Minimal electricity draw (~30â€“60 W during cooking).',
      },
      assumptions: [
        'Assumes 1â€“2 hours of daily cooking with an existing exhaust fan or chimney.',
      ],
    },
  },
  {
    key: 'wet_mop_damp_dust',
    category: 'indoor',
    title_en: 'Wet-mop and damp-dust instead of dry sweeping',
    action_en:
      'Use a damp cloth or wet mop for floors and shelves instead of a dry broom or feather duster.',
    why_it_helps_en:
      'Dry sweeping kicks settled fine dust back into breathing height; damp cleaning traps particles without re-suspending them.',
    effort: 'free',
    applies_when: {},
    priority_weight: 82,
    impact: {
      health: {
        level: 'moderate',
        summary_en: 'Prevents resuspension of settled indoor dust and allergens.',
      },
      cost_inr: { kind: 'free', min: 0, max: 0, period: 'day' },
      emissions: {
        level: 'none',
        direction: 'neutral',
        summary_en: 'Zero emissions impact.',
      },
      assumptions: [
        'Uses existing household mop/cloth and water.',
      ],
    },
  },
  {
    key: 'avoid_indoor_smoke_sources',
    category: 'indoor',
    title_en: 'Pause incense, mosquito coils, and indoor smoke on smog days',
    action_en:
      'Skip agarbatti, dhoop, scented candles, and burning mosquito coils indoors; use window screens or electric/liquid vaporizers if needed.',
    why_it_helps_en:
      'A single burning coil or incense stick in a closed room can push indoor PM2.5 into the unhealthy range.',
    effort: 'free',
    applies_when: {
      aqi_bands: ['moderate', 'sensitive', 'unhealthy', 'very_unhealthy', 'hazardous'],
    },
    priority_weight: 91,
    impact: {
      health: {
        level: 'high',
        summary_en: 'Eliminates a major avoidable source of indoor smoke particles.',
      },
      cost_inr: { kind: 'saves', min: 50, max: 150, period: 'month' },
      emissions: {
        level: 'none',
        direction: 'neutral',
        summary_en: 'Removes indoor combustion smoke.',
      },
      assumptions: [
        'Assumes household occasionally burns incense or mosquito coils.',
      ],
    },
  },
  {
    key: 'seal_door_window_gaps',
    category: 'indoor',
    title_en: 'Seal gaps under doors and around loose windows',
    action_en:
      'Place a rolled towel or adhesive foam weather-strip along door bottoms and rattling window frames on high-smog days.',
    why_it_helps_en:
      'Drafty gaps let outdoor smog seep in continuously; simple sealing keeps cleaner indoor air from escaping.',
    effort: 'low',
    applies_when: {
      aqi_bands: ['unhealthy', 'very_unhealthy', 'hazardous'],
    },
    priority_weight: 84,
    impact: {
      health: {
        level: 'moderate',
        summary_en: 'Slows outdoor PM2.5 infiltration into bedrooms and living areas.',
      },
      cost_inr: { kind: 'costs', min: 150, max: 450, period: 'one_time' },
      emissions: {
        level: 'none',
        direction: 'neutral',
        summary_en: 'Can also reduce heating/cooling energy loss slightly.',
      },
      assumptions: [
        'Towel method is free; foam weather-stripping tape costs â‚¹150â€“â‚¹450 for 1â€“2 rooms.',
      ],
    },
  },
  {
    key: 'optimize_hepa_purifier',
    category: 'indoor',
    title_en: 'Run your HEPA purifier in a closed room & check filters',
    action_en:
      'Keep your air purifier 30 cm away from walls in the bedroom with doors/windows shut, and vacuum the outer pre-filter every 2 weeks.',
    why_it_helps_en:
      'HEPA purifiers work best in an enclosed room; clogged pre-filters cut airflow and clean-air delivery sharply.',
    effort: 'low',
    applies_when: {
      has_air_purifier: true,
    },
    priority_weight: 96,
    impact: {
      health: {
        level: 'high',
        summary_en: 'Maximizes indoor PM2.5 removal where your family sleeps.',
      },
      cost_inr: { kind: 'costs', min: 150, max: 400, period: 'month' },
      emissions: {
        level: 'low',
        direction: 'neutral',
        summary_en: 'Low electricity draw (30â€“50 W on medium/auto speed).',
      },
      assumptions: [
        'Electricity estimate assumes 10â€“12 hours/day at ~â‚¹7â€“â‚¹9/kWh.',
        'Does not include annual HEPA replacement filter cost.',
      ],
    },
  },
  {
    key: 'diy_box_fan_filter_purifier',
    category: 'indoor',
    title_en: 'Build a low-cost box-fan + HEPA/MERV-13 filter purifier',
    action_en:
      'Tape a genuine MERV-13 or HEPA replacement panel to the intake side of a modern box fan with a thermal cutoff, and run it only while awake and attended.',
    why_it_helps_en:
      'When commercial purifiers are out of reach on unhealthy days, a properly sealed fan-filter unit can noticeably reduce bedroom PM2.5.',
    effort: 'medium',
    applies_when: {
      has_air_purifier: false,
      aqi_bands: ['unhealthy', 'very_unhealthy', 'hazardous'],
    },
    priority_weight: 89,
    impact: {
      health: {
        level: 'high',
        summary_en: 'Provides affordable indoor PM2.5 filtration during severe smog.',
      },
      cost_inr: { kind: 'costs', min: 1500, max: 2800, period: 'one_time' },
      emissions: {
        level: 'low',
        direction: 'neutral',
        summary_en: 'Uses ~45â€“65 W while running.',
      },
      assumptions: [
        'Safety note: use a newer UL/ISI-certified fan with overheat protection and never leave unattended.',
        'Cost assumes â‚¹700â€“â‚¹1,200 for a MERV-13/HEPA panel plus â‚¹800â€“â‚¹1,600 for a basic box fan.',
      ],
    },
  },

];
