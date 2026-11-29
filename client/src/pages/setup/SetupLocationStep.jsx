import { Button, Input } from '../../components/ui';
import SlowServerNotice from '../../components/SlowServerNotice/SlowServerNotice';
import { POPULAR_CITIES } from './setupConstants';
import styles from '../Setup.module.css';

export default function SetupLocationStep({
  form,
  error,
  searchQuery,
  onSearchChange,
  onSearchKeyDown,
  searchResults,
  searching,
  isSearchSlow,
  searchError,
  hasSearched,
  activeOptionIdx,
  onSelectCity,
  onQuickPick,
}) {
  return (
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
              onClick={() => onQuickPick(city)}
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
          onChange={onSearchChange}
          onKeyDown={onSearchKeyDown}
          error={error}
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
                  onClick={() => onSelectCity(city)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectCity(city);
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
  );
}

