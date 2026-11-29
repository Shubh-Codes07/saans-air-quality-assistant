/**
 * Curated sustainable habit swap actions (8 items).
 */
export const SWAPS_ACTIONS = [
  {
    key: 'swap_to_public_transport_or_carpool',
    category: 'swaps',
    title_en: 'Take metro, bus, or carpool 2â€“3 days a week',
    action_en:
      'Replace solo car or two-wheeler commutes with metro, bus, or a shared office carpool on at least 2â€“3 workdays each week.',
    why_it_helps_en:
      'Shifting motorized solo trips lowers both tailpipe PM2.5/NOâ‚‚ emissions in your neighbourhood and your fuel spend.',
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
        summary_en: 'Estimated 18â€“45 kg COâ‚‚e/month saved depending on vehicle and distance.',
      },
      assumptions: [
        'Assumes 10â€“20 km round-trip commute shifted 2â€“3 days/week.',
        'Savings vary between two-wheelers (lower fuel) and petrol/diesel cars.',
      ],
    },
  },
  {
    key: 'walk_or_cycle_short_trips',
    category: 'swaps',
    title_en: 'Walk or cycle short 1â€“2 km trips on cleaner days',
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
        summary_en: 'Estimated 6â€“15 kg COâ‚‚e/month avoided on short motorized trips.',
      },
      assumptions: [
        'Assumes 3â€“5 short trips (1â€“2 km) per week replaced on Good/Moderate days.',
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
        'Savings reflect typical daily fuel or transit fare for a 15â€“25 km round trip.',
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
      'Reduces indoor NOâ‚‚ from gas flames and stretches your LPG cylinder further.',
    effort: 'medium',
    applies_when: {
      cooking_fuel: ['lpg', 'png'],
    },
    priority_weight: 76,
    impact: {
      health: {
        level: 'low',
        summary_en: 'Lowers indoor NOâ‚‚ buildup in smaller or less-ventilated kitchens.',
      },
      cost_inr: { kind: 'costs', min: 1500, max: 3500, period: 'one_time' },
      emissions: {
        level: 'low',
        direction: 'lower',
        summary_en: 'Modest reduction in household fossil-gas burn.',
      },
      assumptions: [
        'One-time cost covers a basic 1800â€“2000 W induction cooktop or electric kettle.',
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
        'Monthly electricity estimate assumes 3â€“4 hours/evening of a 1000â€“1500 W heater.',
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
        summary_en: 'Estimated 4â€“12 kg COâ‚‚e/month saved by cutting idle fuel waste.',
      },
      assumptions: [
        'Assumes 10â€“15 minutes of total daily signal idling across 22 commute days/month.',
      ],
    },
  },
];
