import { useState, useEffect } from 'react';

const SLOW_THRESHOLD_MS = 4000;

/**
 * Returns true if `isLoading` remains true for longer than 4 seconds,
 * resetting automatically when loading completes.
 *
 * @param {boolean} isLoading
 * @returns {boolean}
 */
export function useSlowLoading(isLoading) {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      return undefined;
    }

    const timer = setTimeout(() => {
      setIsSlow(true);
    }, SLOW_THRESHOLD_MS);

    return () => {
      clearTimeout(timer);
      setIsSlow(false);
    };
  }, [isLoading]);

  return isLoading && isSlow;
}

