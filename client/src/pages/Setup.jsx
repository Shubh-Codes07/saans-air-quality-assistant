import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { householdSchema } from '@shared/householdSchemas';
import { apiFetch } from '../lib/api';
import { useHousehold } from '../context/HouseholdContext';
import { useSlowLoading } from '../hooks/useSlowLoading';
import SlowServerNotice from '../components/SlowServerNotice/SlowServerNotice';
import { Button, Card, Input, Select, ProgressBar, Skeleton } from '../components/ui';
import styles from './Setup.module.css';

const POPULAR_CITIES = ['Delhi', 'Mumbai', 'Bengaluru', 'Kolkata', 'Hyderabad', 'Lucknow'];

const locationStepSchema = householdSchema.pick({
  city_name: true,
  country: true,
  latitude: true,
  longitude: true,
  timezone: true,
});

const householdStepSchema = householdSchema.pick({
  has_children: true,
  has_elderly: true,
  has_breathing_sensitivity: true,
});

const lifestyleStepSchema = householdSchema.pick({
  commute_mode: true,
  cooking_fuel: true,
  heating_method: true,
  home_type: true,
  has_air_purifier: true,
  preferred_language: true,
});

const COMMUTE_OPTIONS = [
  { value: 'walk', label: 'Walking' },
  { value: 'cycle', label: 'Cycling' },
  { value: 'public_transport', label: 'Public transport (metro / bus)' },
  { value: 'two_wheeler', label: 'Two-wheeler' },
  { value: 'car', label: 'Car / cab' },
  { value: 'work_from_home', label: 'Mostly indoors / work from home' },
];

const COOKING_OPTIONS = [
  { value: 'lpg', label: 'LPG cylinder' },
  { value: 'png', label: 'Piped natural gas (PNG)' },
  { value: 'induction', label: 'Electric / induction' },
  { value: 'firewood_or_biomass', label: 'Firewood, coal, or biomass' },
  { value: 'other', label: 'Other' },
];

const HEATING_OPTIONS = [
  { value: 'none', label: 'No indoor heating needed' },
  { value: 'electric', label: 'Electric heater' },
  { value: 'gas', label: 'Gas heater' },
  { value: 'biomass_or_coal', label: 'Wood, coal, or biomass' },
];

const HOME_OPTIONS = [
  { value: 'apartment', label: 'Apartment / flat' },
  { value: 'independent_house', label: 'Independent house' },
  { value: 'other', label: 'Other' },
];

const LANGUAGE_OPTIONS = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी (Hindi)' },
  { value: 'kn', label: 'ಕನ್ನಡ (Kannada)' },
];

const STEP_TITLES = [
  'Step 1 of 3: Choose your location',
  'Step 2 of 3: Who lives at home?',
  'Step 3 of 3: Daily lifestyle & home',
  'Review your household profile',
];

const INITIAL_FORM = {
  city_name: '',
  country: '',
  latitude: '',
  longitude: '',
  timezone: 'Asia/Kolkata',
  has_children: false,
  has_elderly: false,
  has_breathing_sensitivity: false,
  commute_mode: 'public_transport',
  cooking_fuel: 'lpg',
  heating_method: 'none',
  home_type: 'apartment',
  has_air_purifier: false,
  preferred_language: 'en',
};

function labelFor(options, value) {
  return options.find((o) => o.value === value)?.label || value;
}

export default function Setup() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const { households, createHousehold, updateHousehold } = useHousehold();

  const [step, setStep] = useState(0); // 0,1,2 = 3 steps, 3 = review
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadingEdit, setLoadingEdit] = useState(Boolean(editId));

  // City search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [activeOptionIdx, setActiveOptionIdx] = useState(-1);
  const isSearchSlow = useSlowLoading(searching);

  const stepHeadingRef = useRef(null);
  const skipNextDebounceRef = useRef(false);

  useEffect(() => {
    document.title = editId ? 'Edit Household — Saans' : 'Household Setup — Saans';
  }, [editId]);

  // Load existing household when editing
  useEffect(() => {
    if (!editId) {
      return undefined;
    }

    let cancelled = false;
    async function loadExisting() {
      const fromContext = households.find((h) => h.id === editId);
      if (fromContext) {
        setForm({
          city_name: fromContext.city_name || '',
          country: fromContext.country || '',
          latitude: fromContext.latitude ?? '',
          longitude: fromContext.longitude ?? '',
          timezone: fromContext.timezone || 'Asia/Kolkata',
          has_children: Boolean(fromContext.has_children),
          has_elderly: Boolean(fromContext.has_elderly),
          has_breathing_sensitivity: Boolean(fromContext.has_breathing_sensitivity),
          commute_mode: fromContext.commute_mode || 'public_transport',
          cooking_fuel: fromContext.cooking_fuel || 'lpg',
          heating_method: fromContext.heating_method || 'none',
          home_type: fromContext.home_type || 'apartment',
          has_air_purifier: Boolean(fromContext.has_air_purifier),
          preferred_language: fromContext.preferred_language || 'en',
        });
        skipNextDebounceRef.current = true;
        setSearchQuery(fromContext.city_name || '');
        setLoadingEdit(false);
        return;
      }

      try {
        const res = await apiFetch(`/households/${editId}`);
        if (cancelled) return;
        const hh = res.data;
        setForm({
          city_name: hh.city_name || '',
          country: hh.country || '',
          latitude: hh.latitude ?? '',
          longitude: hh.longitude ?? '',
          timezone: hh.timezone || 'Asia/Kolkata',
          has_children: Boolean(hh.has_children),
          has_elderly: Boolean(hh.has_elderly),
          has_breathing_sensitivity: Boolean(hh.has_breathing_sensitivity),
          commute_mode: hh.commute_mode || 'public_transport',
          cooking_fuel: hh.cooking_fuel || 'lpg',
          heating_method: hh.heating_method || 'none',
          home_type: hh.home_type || 'apartment',
          has_air_purifier: Boolean(hh.has_air_purifier),
          preferred_language: hh.preferred_language || 'en',
        });
        skipNextDebounceRef.current = true;
        setSearchQuery(hh.city_name || '');
      } catch (err) {
        if (!cancelled) {
          setSubmitError(err.message || 'Unable to load household for editing.');
        }
      } finally {
        if (!cancelled) setLoadingEdit(false);
      }
    }

    loadExisting();
    return () => {
      cancelled = true;
    };
  }, [editId, households]);

  // Focus step heading on step change
  useEffect(() => {
    stepHeadingRef.current?.focus();
  }, [step]);

  const runCitySearch = async (q) => {
    const trimmed = q.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setSearchError('');
      setHasSearched(false);
      return;
    }

    setSearching(true);
    setSearchError('');
    try {
      const res = await apiFetch(`/geo/search?q=${encodeURIComponent(trimmed)}`);
      setSearchResults(res.data || []);
      setHasSearched(true);
      setActiveOptionIdx((res.data || []).length > 0 ? 0 : -1);
    } catch (err) {
      setSearchError(err.message || 'Unable to search cities right now.');
      setSearchResults([]);
      setHasSearched(true);
    } finally {
      setSearching(false);
    }
  };

  // Debounced search (350ms)
  useEffect(() => {
    if (skipNextDebounceRef.current) {
      skipNextDebounceRef.current = false;
      return undefined;
    }
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      return undefined;
    }

    const timer = setTimeout(() => {
      runCitySearch(trimmed);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSelectCity = (city) => {
    skipNextDebounceRef.current = true;
    setForm((prev) => ({
      ...prev,
      city_name: city.name,
      country: city.country || '',
      latitude: city.latitude,
      longitude: city.longitude,
      timezone: city.timezone || 'Asia/Kolkata',
    }));
    setSearchQuery(`${city.name}${city.admin1 ? `, ${city.admin1}` : ''}`);
    setSearchResults([]);
    setHasSearched(false);
    setErrors((prev) => ({ ...prev, city_name: undefined, latitude: undefined }));
  };

  const handleQuickPick = (cityName) => {
    skipNextDebounceRef.current = true;
    setSearchQuery(cityName);
    runCitySearch(cityName);
  };

  const handleSearchKeyDown = (e) => {
    if (searchResults.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveOptionIdx((prev) => (prev + 1) % searchResults.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveOptionIdx((prev) => (prev - 1 + searchResults.length) % searchResults.length);
    } else if (e.key === 'Enter' && activeOptionIdx >= 0 && searchResults[activeOptionIdx]) {
      e.preventDefault();
      handleSelectCity(searchResults[activeOptionIdx]);
    } else if (e.key === 'Escape') {
      setSearchResults([]);
      setHasSearched(false);
    }
  };

  const validateCurrentStep = () => {
    setErrors({});
    if (step === 0) {
      if (form.latitude === '' || form.longitude === '') {
        setErrors({ city_name: 'Please search and select a city from the list.' });
        return false;
      }
      const res = locationStepSchema.safeParse({
        city_name: form.city_name,
        country: form.country || null,
        latitude: form.latitude,
        longitude: form.longitude,
        timezone: form.timezone,
      });
      if (!res.success) {
        const nextErrs = {};
        res.error.issues.forEach((i) => {
          nextErrs[i.path[0] || 'city_name'] = i.message;
        });
        setErrors(nextErrs);
        return false;
      }
      return true;
    }

    if (step === 1) {
      const res = householdStepSchema.safeParse({
        has_children: form.has_children,
        has_elderly: form.has_elderly,
        has_breathing_sensitivity: form.has_breathing_sensitivity,
      });
      if (!res.success) return false;
      return true;
    }

    if (step === 2) {
      const res = lifestyleStepSchema.safeParse({
        commute_mode: form.commute_mode,
        cooking_fuel: form.cooking_fuel,
        heating_method: form.heating_method,
        home_type: form.home_type,
        has_air_purifier: form.has_air_purifier,
        preferred_language: form.preferred_language,
      });
      if (!res.success) {
        const nextErrs = {};
        res.error.issues.forEach((i) => {
          nextErrs[i.path[0]] = i.message;
        });
        setErrors(nextErrs);
        return false;
      }
      return true;
    }

    return true;
  };

  const handleNext = () => {
    if (validateCurrentStep()) {
      setStep((prev) => Math.min(3, prev + 1));
    }
  };

  const handleBack = () => {
    setErrors({});
    setSubmitError('');
    setStep((prev) => Math.max(0, prev - 1));
  };

  const handleSubmit = async () => {
    setSubmitError('');
    const parsed = householdSchema.safeParse({
      ...form,
      country: form.country || null,
    });
    if (!parsed.success) {
      setSubmitError(parsed.error.issues[0]?.message || 'Please check your household details.');
      return;
    }

    setSubmitting(true);
    try {
      const saved = editId
        ? await updateHousehold(editId, parsed.data)
        : await createHousehold(parsed.data);
      navigate(`/dashboard/${saved.id}/today`, { replace: true });
    } catch (err) {
      setSubmitError(err.message || 'Unable to save household. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const progressValue = Math.round(((step + 1) / 4) * 100);

  if (loadingEdit) {
    return (
      <main id="main-content" className={styles.wrapper} aria-busy="true">
        <Skeleton variant="title" />
        <Skeleton variant="card" height="240px" />
      </main>
    );
  }

  return (
    <main id="main-content" className={styles.wrapper}>
      <div className={styles.topBar}>
        <Link to="/dashboard" className={styles.backHomeLink}>
          ← Back to dashboard
        </Link>
      </div>

      <Card>
        <div className={styles.progressWrap}>
          <ProgressBar
            value={progressValue}
            label={editId ? 'Edit household' : 'Household setup'}
            showPercent
          />
        </div>

        <h1 ref={stepHeadingRef} tabIndex={-1} className={styles.stepHeading}>
          {STEP_TITLES[step]}
        </h1>

        {step === 0 && (
          <div className={styles.stepBody}>
            <div className={styles.quickPickGroup}>
              <span className={styles.quickPickLabel}>Popular cities:</span>
              <div className={styles.quickPickButtons}>
                {POPULAR_CITIES.map((city) => (
                  <Button
                    key={city}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleQuickPick(city)}
                  >
                    {city}
                  </Button>
                ))}
              </div>
            </div>

            <div className={styles.searchWrap}>
              <Input
                id="city-search-input"
                label="Search your city"
                placeholder="Type at least 2 characters (e.g. Delhi, Bengaluru)"
                value={searchQuery}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (val.trim().length < 2) {
                    setSearchResults([]);
                    setHasSearched(false);
                    setSearchError('');
                  }
                }}
                onKeyDown={handleSearchKeyDown}
                error={errors.city_name}
                role="combobox"
                aria-expanded={searchResults.length > 0}
                aria-controls="city-search-listbox"
                aria-autocomplete="list"
                aria-activedescendant={
                  activeOptionIdx >= 0 && searchResults[activeOptionIdx]
                    ? `city-option-${activeOptionIdx}`
                    : undefined
                }
              />

              {searching && (
                <>
                  <p className={styles.searchStatus} role="status">
                    Searching cities...
                  </p>
                  <SlowServerNotice show={isSearchSlow} />
                </>
              )}

              {searchError && (
                <p className={styles.searchError} role="alert">
                  {searchError}
                </p>
              )}

              {!searching && !searchError && hasSearched && searchResults.length === 0 && (
                <p className={styles.searchStatus} role="status">
                  No matching cities found. Try another spelling or a nearby major city.
                </p>
              )}

              {searchResults.length > 0 && (
                <ul
                  id="city-search-listbox"
                  role="listbox"
                  aria-label="Matching cities"
                  className={styles.listbox}
                >
                  {searchResults.map((city, idx) => {
                    const isSelected = idx === activeOptionIdx;
                    return (
                      <li
                        key={`${city.name}-${city.latitude}-${city.longitude}`}
                        id={`city-option-${idx}`}
                        role="option"
                        aria-selected={isSelected}
                        tabIndex={0}
                        className={`${styles.option} ${isSelected ? styles['option--active'] : ''}`}
                        onClick={() => handleSelectCity(city)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectCity(city);
                          }
                        }}
                      >
                        <span className={styles.optionName}>{city.name}</span>
                        <span className={styles.optionMeta}>
                          {[city.admin1, city.country].filter(Boolean).join(', ')}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {form.city_name && form.latitude !== '' && (
              <div className={styles.selectedCityBox} role="status">
                <strong>Selected location:</strong> {form.city_name}
                {form.country ? `, ${form.country}` : ''} ({Number(form.latitude).toFixed(2)},{' '}
                {Number(form.longitude).toFixed(2)} · {form.timezone})
              </div>
            )}
          </div>
        )}

        {step === 1 && (
          <div className={styles.stepBody}>
            <p className={styles.stepDesc}>
              Select everyone who regularly lives in your home so we can apply stricter safety
              thresholds when needed.
            </p>

            <div className={styles.checkboxList}>
              <label className={styles.checkboxItem}>
                <input
                  type="checkbox"
                  checked={form.has_children}
                  onChange={(e) => setForm((p) => ({ ...p, has_children: e.target.checked }))}
                />
                <span>Children (under 18)</span>
              </label>

              <label className={styles.checkboxItem}>
                <input
                  type="checkbox"
                  checked={form.has_elderly}
                  onChange={(e) => setForm((p) => ({ ...p, has_elderly: e.target.checked }))}
                />
                <span>Older adults (60+)</span>
              </label>

              <label className={styles.checkboxItem}>
                <input
                  type="checkbox"
                  checked={form.has_breathing_sensitivity}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, has_breathing_sensitivity: e.target.checked }))
                  }
                />
                <span>
                  Anyone sensitive to polluted air (for example, with asthma or respiratory
                  sensitivity)
                </span>
              </label>
            </div>

            <div className={styles.privacyNote} role="note">
              <strong>Privacy note:</strong> We never store medical records, diagnoses, or your
              exact street address.
            </div>
          </div>
        )}

        {step === 2 && (
          <div className={styles.stepBody}>
            <Select
              id="commute-mode"
              label="Primary commute mode"
              options={COMMUTE_OPTIONS}
              value={form.commute_mode}
              onChange={(e) => setForm((p) => ({ ...p, commute_mode: e.target.value }))}
              error={errors.commute_mode}
            />

            <Select
              id="cooking-fuel"
              label="Primary cooking fuel"
              options={COOKING_OPTIONS}
              value={form.cooking_fuel}
              onChange={(e) => setForm((p) => ({ ...p, cooking_fuel: e.target.value }))}
              error={errors.cooking_fuel}
            />

            <Select
              id="heating-method"
              label="Indoor heating method"
              options={HEATING_OPTIONS}
              value={form.heating_method}
              onChange={(e) => setForm((p) => ({ ...p, heating_method: e.target.value }))}
              error={errors.heating_method}
            />

            <Select
              id="home-type"
              label="Home type"
              options={HOME_OPTIONS}
              value={form.home_type}
              onChange={(e) => setForm((p) => ({ ...p, home_type: e.target.value }))}
              error={errors.home_type}
            />

            <label className={styles.checkboxItem}>
              <input
                type="checkbox"
                checked={form.has_air_purifier}
                onChange={(e) => setForm((p) => ({ ...p, has_air_purifier: e.target.checked }))}
              />
              <span>We have a HEPA air purifier at home</span>
            </label>

            <Select
              id="preferred-language"
              label="Preferred language for AI plans"
              options={LANGUAGE_OPTIONS}
              value={form.preferred_language}
              onChange={(e) => setForm((p) => ({ ...p, preferred_language: e.target.value }))}
              error={errors.preferred_language}
            />
          </div>
        )}

        {step === 3 && (
          <div className={styles.stepBody}>
            <dl className={styles.reviewList}>
              <div className={styles.reviewRow}>
                <dt>Location</dt>
                <dd>
                  {form.city_name}
                  {form.country ? `, ${form.country}` : ''} ({form.timezone})
                </dd>
              </div>
              <div className={styles.reviewRow}>
                <dt>Household sensitivity</dt>
                <dd>
                  {[
                    form.has_children && 'Children',
                    form.has_elderly && 'Older adults (60+)',
                    form.has_breathing_sensitivity && 'Breathing sensitivity',
                  ]
                    .filter(Boolean)
                    .join(', ') || 'Standard household'}
                </dd>
              </div>
              <div className={styles.reviewRow}>
                <dt>Commute</dt>
                <dd>{labelFor(COMMUTE_OPTIONS, form.commute_mode)}</dd>
              </div>
              <div className={styles.reviewRow}>
                <dt>Cooking &amp; heating</dt>
                <dd>
                  {labelFor(COOKING_OPTIONS, form.cooking_fuel)} ·{' '}
                  {labelFor(HEATING_OPTIONS, form.heating_method)}
                </dd>
              </div>
              <div className={styles.reviewRow}>
                <dt>Home &amp; purifier</dt>
                <dd>
                  {labelFor(HOME_OPTIONS, form.home_type)} ·{' '}
                  {form.has_air_purifier ? 'Has purifier' : 'No purifier'}
                </dd>
              </div>
              <div className={styles.reviewRow}>
                <dt>Plan language</dt>
                <dd>{labelFor(LANGUAGE_OPTIONS, form.preferred_language)}</dd>
              </div>
            </dl>

            {submitError && (
              <div className={styles.submitError} role="alert">
                {submitError}
              </div>
            )}
          </div>
        )}

        <div className={styles.actions}>
          {step > 0 ? (
            <Button type="button" variant="outline" onClick={handleBack} disabled={submitting}>
              Back
            </Button>
          ) : (
            <span />
          )}

          {step < 3 ? (
            <Button type="button" variant="primary" onClick={handleNext}>
              Next
            </Button>
          ) : (
            <Button type="button" variant="accent" onClick={handleSubmit} disabled={submitting}>
              {submitting ? 'Saving household...' : editId ? 'Save changes' : "Save & view today's air"}
            </Button>
          )}
        </div>
      </Card>
    </main>
  );
}
