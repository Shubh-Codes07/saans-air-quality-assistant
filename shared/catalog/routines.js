/**
 * Curated low-emission daily routine actions (8 items).
 */
export const ROUTINES_ACTIONS = [
  {
    key: 'shift_outdoor_exercise_window',
    category: 'routines',
    title_en: 'Move outdoor exercise to the cleanest window',
    action_en:
      'Schedule your run, brisk walk, or yoga during the cleanest hours shown in your forecast rather than early-morning or evening traffic peaks.',
    why_it_helps_en:
      'Heavy breathing during exercise draws pollutants deeper into the lungs; shifting to lower-AQI hours cuts total inhaled PM2.5.',
    effort: 'free',
    applies_when: {
      aqi_bands: ['good', 'moderate', 'sensitive'],
    },
    window_activity: 'outdoor_exercise',
    priority_weight: 95,
    impact: {
      health: {
        level: 'high',
        summary_en: 'Substantially lowers inhaled PM2.5 during deep-breathing exercise.',
      },
      cost_inr: { kind: 'free', min: 0, max: 0, period: 'day' },
      emissions: {
        level: 'none',
        direction: 'neutral',
        summary_en: 'Zero added emissions; keeps active outdoor habits.',
      },
      assumptions: [
        'Assumes 30â€“45 minutes of moderate outdoor exercise.',
        'Hourly pollution varies between morning/evening inversion peaks and midday.',
      ],
    },
  },
  {
    key: 'move_exercise_indoors',
    category: 'routines',
    title_en: 'Switch to indoor workouts on high-smog days',
    action_en:
      'Replace outdoor runs or cycling with indoor bodyweight exercises, stretching, or stair climbing until outdoor AQI improves.',
    why_it_helps_en:
      'Vigorous outdoor exertion at unhealthy AQI multiplies particulate intake by 3â€“5x compared to resting indoors.',
    effort: 'free',
    applies_when: {
      aqi_bands: ['unhealthy', 'very_unhealthy', 'hazardous'],
    },
    priority_weight: 98,
    impact: {
      health: {
        level: 'high',
        summary_en: 'Avoids peak respiratory irritation and high-volume PM2.5 inhalation.',
      },
      cost_inr: { kind: 'free', min: 0, max: 0, period: 'day' },
      emissions: {
        level: 'none',
        direction: 'neutral',
        summary_en: 'Zero emissions impact.',
      },
      assumptions: [
        'Assumes indoor air is cleaner than peak outdoor smog with windows shut.',
        'Based on 30â€“45 minutes of moderate indoor movement.',
      ],
    },
  },
  {
    key: 'shift_commute_off_peak',
    category: 'routines',
    title_en: 'Shift your commute away from peak smog hours',
    action_en:
      'When your schedule allows, leave 45â€“60 minutes earlier or later to travel inside the safer commute window.',
    why_it_helps_en:
      'Commuting during traffic and temperature-inversion peaks exposes you to concentrated roadside exhaust and particulate matter.',
    effort: 'free',
    applies_when: {
      aqi_bands: ['moderate', 'sensitive', 'unhealthy', 'very_unhealthy', 'hazardous'],
      commute_mode: ['walk', 'cycle', 'public_transport', 'two_wheeler', 'car'],
    },
    window_activity: 'commute',
    priority_weight: 88,
    impact: {
      health: {
        level: 'moderate',
        summary_en: 'Reduces daily transit exposure to roadside PM2.5 and NOâ‚‚.',
      },
      cost_inr: { kind: 'free', min: 0, max: 0, period: 'day' },
      emissions: {
        level: 'low',
        direction: 'lower',
        summary_en: 'Slightly lower idling fuel burn when avoiding peak congestion.',
      },
      assumptions: [
        'Assumes flexible arrival/departure by 45â€“60 minutes.',
        'Applies to 30â€“60 minute daily one-way commutes.',
      ],
    },
  },
  {
    key: 'wear_n95_respirator',
    category: 'routines',
    title_en: 'Wear a well-fitted N95/FFP2 respirator outdoors',
    action_en:
      'Use a snug N95 or FFP2-class respirator (with nose clip pressed firm, no beard gaps) for unavoidable outdoor travel.',
    why_it_helps_en:
      'Only well-fitted N95/FFP2 respirators filter fine PM2.5 particles effectively; cloth and surgical masks offer little PM2.5 protection.',
    effort: 'low',
    applies_when: {
      aqi_bands: ['sensitive', 'unhealthy', 'very_unhealthy', 'hazardous'],
    },
    priority_weight: 94,
    impact: {
      health: {
        level: 'high',
        summary_en: 'Significantly cuts fine PM2.5 inhalation during unavoidable outdoor time.',
      },
      cost_inr: { kind: 'costs', min: 80, max: 250, period: 'month' },
      emissions: {
        level: 'none',
        direction: 'neutral',
        summary_en: 'Negligible lifecycle impact when masks are aired and reused safely.',
      },
      assumptions: [
        'Assumes 2â€“4 reusable N95/FFP2 masks per person per month at â‚¹40â€“â‚¹80 each.',
        'Protection depends on a tight facial seal without air leaks.',
      ],
    },
  },
  {
    key: 'kids_play_safe_window',
    category: 'routines',
    title_en: 'Time childrenâ€™s outdoor play for safer hours',
    action_en:
      'Keep childrenâ€™s outdoor play inside the recommended safe play window, or choose indoor games when no safe window exists.',
    why_it_helps_en:
      'Children breathe faster per kilogram of body weight than adults, making them more sensitive to elevated PM2.5.',
    effort: 'free',
    applies_when: {
      has_children: true,
    },
    window_activity: 'kids_outdoor_play',
    priority_weight: 99,
    impact: {
      health: {
        level: 'high',
        summary_en: 'Protects developing lungs from peak afternoon/evening smog.',
      },
      cost_inr: { kind: 'free', min: 0, max: 0, period: 'day' },
      emissions: {
        level: 'none',
        direction: 'neutral',
        summary_en: 'Zero emissions impact.',
      },
      assumptions: [
        'Applies stricter sensitive-group AQI thresholds for children.',
        'Assumes 30â€“60 minutes of daily active play.',
      ],
    },
  },
  {
    key: 'combine_daily_errands',
    category: 'routines',
    title_en: 'Combine errands into one trip',
    action_en:
      'Group grocery, pharmacy, and school runs into a single planned outing instead of multiple short trips.',
    why_it_helps_en:
      'Fewer trips cut both your personal time spent in traffic pollution and cold-start vehicle exhaust.',
    effort: 'free',
    applies_when: {
      commute_mode: ['two_wheeler', 'car', 'public_transport', 'walk', 'cycle'],
    },
    priority_weight: 72,
    impact: {
      health: {
        level: 'low',
        summary_en: 'Reduces total minutes spent near busy roads.',
      },
      cost_inr: { kind: 'saves', min: 100, max: 350, period: 'month' },
      emissions: {
        level: 'low',
        direction: 'lower',
        summary_en: 'Estimated 3â€“8 kg COâ‚‚e/month saved by cutting cold-start short trips.',
      },
      assumptions: [
        'Assumes 2â€“3 fewer short motorized errands per week (2â€“4 km each).',
        'Fuel savings based on typical urban petrol prices.',
      ],
    },
  },
  {
    key: 'avoid_traffic_roadside_smoke',
    category: 'routines',
    title_en: 'Choose side streets away from heavy traffic',
    action_en:
      'Walk or cycle along quieter residential lanes one block off main arterial roads, and step away from roadside waste fires.',
    why_it_helps_en:
      'Pollutant concentrations drop sharply even 50â€“100 metres away from heavy diesel traffic and open burning.',
    effort: 'free',
    applies_when: {
      commute_mode: ['walk', 'cycle', 'two_wheeler'],
    },
    priority_weight: 80,
    impact: {
      health: {
        level: 'moderate',
        summary_en: 'Lowers acute exposure to tailpipe exhaust and black carbon.',
      },
      cost_inr: { kind: 'free', min: 0, max: 0, period: 'day' },
      emissions: {
        level: 'none',
        direction: 'neutral',
        summary_en: 'Zero added emissions.',
      },
      assumptions: [
        'Assumes parallel side streets are available within 1â€“2 minutes of main roads.',
      ],
    },
  },
  {
    key: 'check_daily_forecast_first',
    category: 'routines',
    title_en: 'Check the hourly air forecast before heading out',
    action_en:
      'Take 30 seconds each morning to review todayâ€™s best and worst hours before planning outdoor chores or visits.',
    why_it_helps_en:
      'Urban AQI often swings 2â€“3x within the same day; timing errands around the curve avoids unnecessary exposure.',
    effort: 'free',
    applies_when: {},
    priority_weight: 65,
    impact: {
      health: {
        level: 'low',
        summary_en: 'Helps avoid unexpected spikes during daily routines.',
      },
      cost_inr: { kind: 'free', min: 0, max: 0, period: 'day' },
      emissions: {
        level: 'none',
        direction: 'neutral',
        summary_en: 'Zero emissions impact.',
      },
      assumptions: [
        'Based on modeled 24-hour US AQI forecast curves.',
      ],
    },
  },

];
