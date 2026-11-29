import { useState, useEffect, useRef, useCallback } from 'react';
import { apiFetch } from '../../lib/api';
import { useSlowLoading } from '../../hooks/useSlowLoading';

/** Debounce delay (ms) for city geocoding search input. */
const CITY_SEARCH_DEBOUNCE_MS = 350;

/**
 * Manages debounced city geocoding search, results state, slow-loading indicator,
 * and accessible listbox keyboard navigation for the Setup location step.
 *
 * @param {(city: Object) => void} onSelectCity
 */
export function useCitySearch(onSelectCity) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [activeOptionIdx, setActiveOptionIdx] = useState(-1);
  const isSearchSlow = useSlowLoading(searching);

  // Prevents the debounce effect from firing a redundant search when searchQuery is set programmatically (edit load or city pick).
  const skipNextDebounceRef = useRef(false);

  const runCitySearch = useCallback(async (q) => {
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
  }, []);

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
  }, [searchQuery, runCitySearch]);

  const setSearchQueryProgrammatically = useCallback((value) => {
    skipNextDebounceRef.current = true;
    setSearchQuery(value);
  }, []);

  const handleSelectCity = useCallback(
    (city) => {
      skipNextDebounceRef.current = true;
      onSelectCity(city);
      setSearchQuery(`${city.name}${city.admin1 ? `, ${city.admin1}` : ''}`);
      setSearchResults([]);
      setHasSearched(false);
    },
    [onSelectCity],
  );

  const handleQuickPick = useCallback(
    (cityName) => {
      skipNextDebounceRef.current = true;
      setSearchQuery(cityName);
      runCitySearch(cityName);
    },
    [runCitySearch],
  );

  const handleSearchChange = useCallback((e) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (val.trim().length < 2) {
      setSearchResults([]);
      setHasSearched(false);
      setSearchError('');
    }
  }, []);

  const handleSearchKeyDown = useCallback(
    (e) => {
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
    },
    [searchResults, activeOptionIdx, handleSelectCity],
  );

  return {
    searchQuery,
    setSearchQueryProgrammatically,
    searchResults,
    searching,
    isSearchSlow,
    searchError,
    hasSearched,
    activeOptionIdx,
    handleSelectCity,
    handleQuickPick,
    handleSearchChange,
    handleSearchKeyDown,
  };
}

