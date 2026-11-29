import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { householdSchema } from '@shared/householdSchemas';
import { apiFetch } from '../lib/api';
import { useHousehold } from '../context/HouseholdContext';
import { useSlowLoading } from '../hooks/useSlowLoading';
import { Button, Card, ProgressBar, Skeleton } from '../components/ui';
import SetupLocationStep from './setup/SetupLocationStep';
import SetupHouseholdStep from './setup/SetupHouseholdStep';
import SetupLifestyleStep from './setup/SetupLifestyleStep';
import SetupReviewStep from './setup/SetupReviewStep';
import styles from './Setup.module.css';

/** Debounce delay (ms) for city geocoding search input. */
const CITY_SEARCH_DEBOUNCE_MS = 350;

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

function mapHouseholdToForm(hh) {
  return {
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
  };
}

export default function Setup() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const { households, createHousehold, updateHousehold } = useHousehold();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loadingEdit, setLoadingEdit] = useState(Boolean(editId));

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

  useEffect(() => {
    if (!editId) return undefined;

    let cancelled = false;
    async function loadExisting() {
      const fromContext = households.find((h) => h.id === editId);
      if (fromContext) {
        setForm(mapHouseholdToForm(fromContext));
        skipNextDebounceRef.current = true;
        setSearchQuery(fromContext.city_name || '');
        setLoadingEdit(false);
        return;
      }

      try {
        const res = await apiFetch(`/households/${editId}`);
        if (cancelled) return;
        setForm(mapHouseholdToForm(res.data));
        skipNextDebounceRef.current = true;
        setSearchQuery(res.data.city_name || '');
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

  useEffect(() => {
    if (skipNextDebounceRef.current) {
      skipNextDebounceRef.current = false;
      return undefined;
    }
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) return undefined;

    const timer = setTimeout(() => {
      runCitySearch(trimmed);
    }, CITY_SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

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

  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (val.trim().length < 2) {
      setSearchResults([]);
      setHasSearched(false);
      setSearchError('');
    }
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
      return householdStepSchema.safeParse({
        has_children: form.has_children,
        has_elderly: form.has_elderly,
        has_breathing_sensitivity: form.has_breathing_sensitivity,
      }).success;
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
    if (validateCurrentStep()) setStep((prev) => Math.min(3, prev + 1));
  };

  const handleBack = () => {
    setErrors({});
    setSubmitError('');
    setStep((prev) => Math.max(0, prev - 1));
  };

  const handleSubmit = async () => {
    setSubmitError('');
    const parsed = householdSchema.safeParse({ ...form, country: form.country || null });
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
          <SetupLocationStep
            form={form}
            error={errors.city_name}
            searchQuery={searchQuery}
            onSearchChange={handleSearchChange}
            onSearchKeyDown={handleSearchKeyDown}
            searchResults={searchResults}
            searching={searching}
            isSearchSlow={isSearchSlow}
            searchError={searchError}
            hasSearched={hasSearched}
            activeOptionIdx={activeOptionIdx}
            onSelectCity={handleSelectCity}
            onQuickPick={handleQuickPick}
          />
        )}

        {step === 1 && <SetupHouseholdStep form={form} onChange={updateField} />}

        {step === 2 && (
          <SetupLifestyleStep form={form} errors={errors} onChange={updateField} />
        )}

        {step === 3 && <SetupReviewStep form={form} submitError={submitError} />}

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
              {submitting
                ? 'Saving household...'
                : editId
                  ? 'Save changes'
                  : "Save & view today's air"}
            </Button>
          )}
        </div>
      </Card>
    </main>
  );
}
