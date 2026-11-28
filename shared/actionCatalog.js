import { classifyAqi } from './airRules.js';

/**
 * Curated, evidence-grounded action catalog for Saans.
 * ALL impact numbers, ranges, and assumptions live exclusively in this module.
 * All cost/emissions/health figures are conservative estimates, never medical advice.
 */
export const ACTION_CATALOG = [
  // =========================================================================
  // ROUTINES (8)
  // =========================================================================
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
        'Assumes 30–45 minutes of moderate outdoor exercise.',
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
      'Vigorous outdoor exertion at unhealthy AQI multiplies particulate intake by 3–5x compared to resting indoors.',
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
        'Based on 30–45 minutes of moderate indoor movement.',
      ],
    },
  },
  {
    key: 'shift_commute_off_peak',
    category: 'routines',
    title_en: 'Shift your commute away from peak smog hours',
    action_en:
      'When your schedule allows, leave 45–60 minutes earlier or later to travel inside the safer commute window.',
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
        summary_en: 'Reduces daily transit exposure to roadside PM2.5 and NO₂.',
      },
      cost_inr: { kind: 'free', min: 0, max: 0, period: 'day' },
      emissions: {
        level: 'low',
        direction: 'lower',
        summary_en: 'Slightly lower idling fuel burn when avoiding peak congestion.',
      },
      assumptions: [
        'Assumes flexible arrival/departure by 45–60 minutes.',
        'Applies to 30–60 minute daily one-way commutes.',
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
        'Assumes 2–4 reusable N95/FFP2 masks per person per month at ₹40–₹80 each.',
        'Protection depends on a tight facial seal without air leaks.',
      ],
    },
  },
  {
    key: 'kids_play_safe_window',
    category: 'routines',
    title_en: 'Time children’s outdoor play for safer hours',
    action_en:
      'Keep children’s outdoor play inside the recommended safe play window, or choose indoor games when no safe window exists.',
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
        'Assumes 30–60 minutes of daily active play.',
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
        summary_en: 'Estimated 3–8 kg CO₂e/month saved by cutting cold-start short trips.',
      },
      assumptions: [
        'Assumes 2–3 fewer short motorized errands per week (2–4 km each).',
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
      'Pollutant concentrations drop sharply even 50–100 metres away from heavy diesel traffic and open burning.',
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
        'Assumes parallel side streets are available within 1–2 minutes of main roads.',
      ],
    },
  },
  {
    key: 'check_daily_forecast_first',
    category: 'routines',
    title_en: 'Check the hourly air forecast before heading out',
    action_en:
      'Take 30 seconds each morning to review today’s best and worst hours before planning outdoor chores or visits.',
    why_it_helps_en:
      'Urban AQI often swings 2–3x within the same day; timing errands around the curve avoids unnecessary exposure.',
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

  // =========================================================================
  // INDOOR AIR QUALITY HACKS (8)
  // =========================================================================
  {
    key: 'ventilate_best_window',
    category: 'indoor',
    title_en: 'Ventilate your home during the cleanest daytime window',
    action_en:
      'Open opposite windows for 20–30 minutes during the recommended ventilation window to flush stale indoor air.',
    why_it_helps_en:
      'Cross-ventilation during lower-AQI afternoon hours clears indoor CO₂ and cooking fumes without inviting peak morning/night smog.',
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
        'Assumes cross-ventilation is possible for 20–30 minutes.',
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
      'Cooking—especially high-heat frying and tadka—creates sharp indoor PM2.5 and NO₂ spikes that linger for hours.',
    effort: 'free',
    applies_when: {},
    priority_weight: 88,
    impact: {
      health: {
        level: 'high',
        summary_en: 'Captures indoor cooking smoke and NO₂ at the source.',
      },
      cost_inr: { kind: 'costs', min: 20, max: 60, period: 'month' },
      emissions: {
        level: 'none',
        direction: 'neutral',
        summary_en: 'Minimal electricity draw (~30–60 W during cooking).',
      },
      assumptions: [
        'Assumes 1–2 hours of daily cooking with an existing exhaust fan or chimney.',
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
        'Towel method is free; foam weather-stripping tape costs ₹150–₹450 for 1–2 rooms.',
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
        summary_en: 'Low electricity draw (30–50 W on medium/auto speed).',
      },
      assumptions: [
        'Electricity estimate assumes 10–12 hours/day at ~₹7–₹9/kWh.',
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
        summary_en: 'Uses ~45–65 W while running.',
      },
      assumptions: [
        'Safety note: use a newer UL/ISI-certified fan with overheat protection and never leave unattended.',
        'Cost assumes ₹700–₹1,200 for a MERV-13/HEPA panel plus ₹800–₹1,600 for a basic box fan.',
      ],
    },
  },

  // =========================================================================
  // SUSTAINABLE ALTERNATIVES & SWAPS (8)
  // =========================================================================
  {
    key: 'swap_to_public_transport_or_carpool',
    category: 'swaps',
    title_en: 'Take metro, bus, or carpool 2–3 days a week',
    action_en:
      'Replace solo car or two-wheeler commutes with metro, bus, or a shared office carpool on at least 2–3 workdays each week.',
    why_it_helps_en:
      'Shifting motorized solo trips lowers both tailpipe PM2.5/NO₂ emissions in your neighbourhood and your fuel spend.',
    effort: 'low',
    applies_when: {
      commute_mode: ['car', 'two_wheeler'],
    },
    priority_weight: 92,
    impact: {
      health: {
        level: 'moderate',
        summary_en: 'Reduces community tailpipe emissions along your commute corridor.',
      },
      cost_inr: { kind: 'saves', min: 800, max: 2500, period: 'month' },
      emissions: {
        level: 'moderate',
        direction: 'lower',
        summary_en: 'Estimated 18–45 kg CO₂e/month saved depending on vehicle and distance.',
      },
      assumptions: [
        'Assumes 10–20 km round-trip commute shifted 2–3 days/week.',
        'Savings vary between two-wheelers (lower fuel) and petrol/diesel cars.',
      ],
    },
  },
  {
    key: 'walk_or_cycle_short_trips',
    category: 'swaps',
    title_en: 'Walk or cycle short 1–2 km trips on cleaner days',
    action_en:
      'Leave the vehicle parked for neighbourhood errands under 2 km when AQI is Good or Moderate.',
    why_it_helps_en:
      'Short cold-engine trips emit disproportionately high pollutants per kilometre; walking or cycling on clean days eliminates them.',
    effort: 'free',
    applies_when: {
      aqi_bands: ['good', 'moderate'],
      commute_mode: ['car', 'two_wheeler', 'public_transport'],
    },
    priority_weight: 85,
    impact: {
      health: {
        level: 'moderate',
        summary_en: 'Adds light daily movement on low-pollution days.',
      },
      cost_inr: { kind: 'saves', min: 300, max: 900, period: 'month' },
      emissions: {
        level: 'low',
        direction: 'lower',
        summary_en: 'Estimated 6–15 kg CO₂e/month avoided on short motorized trips.',
      },
      assumptions: [
        'Assumes 3–5 short trips (1–2 km) per week replaced on Good/Moderate days.',
      ],
    },
  },
  {
    key: 'work_from_home_severe_days',
    category: 'swaps',
    title_en: 'Work or study remotely on Very Unhealthy / Hazardous days',
    action_en:
      'If your workplace or school permits remote days during severe smog alerts, skip the commute entirely.',
    why_it_helps_en:
      'Eliminating a commute during severe pollution cuts both personal exposure and peak-hour traffic emissions.',
    effort: 'free',
    applies_when: {
      aqi_bands: ['very_unhealthy', 'hazardous'],
      commute_mode: ['car', 'two_wheeler', 'public_transport'],
    },
    priority_weight: 94,
    impact: {
      health: {
        level: 'high',
        summary_en: 'Avoids prolonged severe-AQI exposure in transit.',
      },
      cost_inr: { kind: 'saves', min: 100, max: 350, period: 'day' },
      emissions: {
        level: 'moderate',
        direction: 'lower',
        summary_en: 'Eliminates one full day of commute tailpipe emissions.',
      },
      assumptions: [
        'Savings reflect typical daily fuel or transit fare for a 15–25 km round trip.',
      ],
    },
  },
  {
    key: 'swap_biomass_cooking_to_clean_fuel',
    category: 'swaps',
    title_en: 'Transition from firewood or biomass cooking to LPG, PNG, or induction',
    action_en:
      'Use clean-burning LPG, piped gas (PNG), or an electric induction cooktop for daily meals instead of firewood, dung, or crop residue.',
    why_it_helps_en:
      'Solid biomass cooking produces extreme indoor PM2.5 and carbon monoxide levels inside the kitchen; clean fuels cut indoor smoke dramatically.',
    effort: 'medium',
    applies_when: {
      cooking_fuel: ['firewood_or_biomass', 'other'],
    },
    priority_weight: 99,
    impact: {
      health: {
        level: 'high',
        summary_en: 'Dramatically reduces indoor kitchen smoke for the cook and children.',
      },
      cost_inr: { kind: 'costs', min: 400, max: 900, period: 'month' },
      emissions: {
        level: 'high',
        direction: 'lower',
        summary_en: 'Major reduction in black carbon and incomplete-combustion emissions.',
      },
      assumptions: [
        'Monthly cost reflects typical subsidized/standard LPG refill or induction electricity for a family of 4.',
        'Eligible households may qualify for government clean-cooking subsidies.',
      ],
    },
  },
  {
    key: 'upgrade_lpg_to_induction_supplement',
    category: 'swaps',
    title_en: 'Use an electric kettle or induction burner for boiling & tea',
    action_en:
      'Shift high-frequency boiling (tea, milk, water, dal) from gas flames to an electric kettle or single induction cooktop.',
    why_it_helps_en:
      'Reduces indoor NO₂ from gas flames and stretches your LPG cylinder further.',
    effort: 'medium',
    applies_when: {
      cooking_fuel: ['lpg', 'png'],
    },
    priority_weight: 76,
    impact: {
      health: {
        level: 'low',
        summary_en: 'Lowers indoor NO₂ buildup in smaller or less-ventilated kitchens.',
      },
      cost_inr: { kind: 'costs', min: 1500, max: 3500, period: 'one_time' },
      emissions: {
        level: 'low',
        direction: 'lower',
        summary_en: 'Modest reduction in household fossil-gas burn.',
      },
      assumptions: [
        'One-time cost covers a basic 1800–2000 W induction cooktop or electric kettle.',
      ],
    },
  },
  {
    key: 'swap_biomass_heating_to_electric',
    category: 'swaps',
    title_en: 'Replace wood, coal, or sigri heating with electric heating & layering',
    action_en:
      'Avoid burning wood, charcoal, or coal indoors for winter warmth; combine warm layers, rugs, and an oil-filled/electric heater when needed.',
    why_it_helps_en:
      'Indoor biomass or coal braziers release dangerous PM2.5 and carbon monoxide into closed winter rooms.',
    effort: 'medium',
    applies_when: {
      heating_method: ['biomass_or_coal', 'gas'],
    },
    priority_weight: 98,
    impact: {
      health: {
        level: 'high',
        summary_en: 'Eliminates indoor coal/wood smoke and carbon monoxide risk.',
      },
      cost_inr: { kind: 'costs', min: 600, max: 1500, period: 'month' },
      emissions: {
        level: 'high',
        direction: 'lower',
        summary_en: 'Cuts neighbourhood black carbon and winter smog.',
      },
      assumptions: [
        'Monthly electricity estimate assumes 3–4 hours/evening of a 1000–1500 W heater.',
      ],
    },
  },
  {
    key: 'never_burn_waste_or_leaves',
    category: 'swaps',
    title_en: 'Compost dry leaves and never burn garden or household waste',
    action_en:
      'Bag dry leaves for municipal green-waste collection or a simple compost bin rather than burning them.',
    why_it_helps_en:
      'Open leaf and trash burning is one of the highest-intensity local PM2.5 and toxic smoke sources on winter evenings.',
    effort: 'free',
    applies_when: {},
    priority_weight: 84,
    impact: {
      health: {
        level: 'moderate',
        summary_en: 'Prevents dense toxic smoke plumes near your home and neighbours.',
      },
      cost_inr: { kind: 'free', min: 0, max: 0, period: 'day' },
      emissions: {
        level: 'moderate',
        direction: 'lower',
        summary_en: 'Prevents open-burning particulate and black-carbon emissions.',
      },
      assumptions: [
        'Assumes access to municipal waste collection or a small yard/balcony bin.',
      ],
    },
  },
  {
    key: 'switch_off_engine_at_signals',
    category: 'swaps',
    title_en: 'Switch off your engine at red lights over 20 seconds',
    action_en:
      'Turn off your car or two-wheeler engine at long traffic signals and railway crossings.',
    why_it_helps_en:
      'Idling vehicles burn fuel with zero distance covered, concentrating exhaust right at breathing height in traffic queues.',
    effort: 'free',
    applies_when: {
      commute_mode: ['car', 'two_wheeler'],
    },
    priority_weight: 78,
    impact: {
      health: {
        level: 'low',
        summary_en: 'Reduces localized tailpipe emissions at intersections.',
      },
      cost_inr: { kind: 'saves', min: 150, max: 450, period: 'month' },
      emissions: {
        level: 'low',
        direction: 'lower',
        summary_en: 'Estimated 4–12 kg CO₂e/month saved by cutting idle fuel waste.',
      },
      assumptions: [
        'Assumes 10–15 minutes of total daily signal idling across 22 commute days/month.',
      ],
    },
  },
];

export const ACTION_CATALOG_BY_KEY = Object.fromEntries(
  ACTION_CATALOG.map((item) => [item.key, item]),
);

/**
 * Checks whether a catalog item's declarative applies_when rules match the household & AQI band.
 *
 * @param {Object} item
 * @param {Object} household
 * @param {string} aqiBand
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
 *
 * @param {Object} household
 * @param {Object|null} summary
 * @param {Object|null} windows
 * @returns {{
 *   aqiBand: string,
 *   routines: Array<Object>,
 *   indoor: Array<Object>,
 *   swaps: Array<Object>,
 *   allSelected: Array<Object>,
 *   top_3: Array<Object>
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

  const pickCategory = (cat, limit) =>
    scored
      .filter((i) => i.category === cat)
      .slice(0, limit)
      .map(({ _score, ...rest }) => rest);

  const routines = pickCategory('routines', 4);
  const indoor = pickCategory('indoor', 4);
  const swaps = pickCategory('swaps', 3);

  const allSelected = [...routines, ...indoor, ...swaps];

  // Top 3 across all selected items, preserving highest overall priority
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
