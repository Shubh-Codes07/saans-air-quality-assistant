export const POPULAR_CITIES = ['Delhi', 'Mumbai', 'Bengaluru', 'Kolkata', 'Hyderabad', 'Lucknow'];

export const COMMUTE_OPTIONS = [
  { value: 'walk', label: 'Walking' },
  { value: 'cycle', label: 'Cycling' },
  { value: 'public_transport', label: 'Public transport (metro / bus)' },
  { value: 'two_wheeler', label: 'Two-wheeler' },
  { value: 'car', label: 'Car / cab' },
  { value: 'work_from_home', label: 'Mostly indoors / work from home' },
];

export const COOKING_OPTIONS = [
  { value: 'lpg', label: 'LPG cylinder' },
  { value: 'png', label: 'Piped natural gas (PNG)' },
  { value: 'induction', label: 'Electric / induction' },
  { value: 'firewood_or_biomass', label: 'Firewood, coal, or biomass' },
  { value: 'other', label: 'Other' },
];

export const HEATING_OPTIONS = [
  { value: 'none', label: 'No indoor heating needed' },
  { value: 'electric', label: 'Electric heater' },
  { value: 'gas', label: 'Gas heater' },
  { value: 'biomass_or_coal', label: 'Wood, coal, or biomass' },
];

export const HOME_OPTIONS = [
  { value: 'apartment', label: 'Apartment / flat' },
  { value: 'independent_house', label: 'Independent house' },
  { value: 'other', label: 'Other' },
];

export const LANGUAGE_OPTIONS = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी (Hindi)' },
  { value: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
];

export function labelFor(options, value) {
  return options.find((o) => o.value === value)?.label || value;
}

