import { useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../lib/api';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Shared hook to load, auto-generate, regenerate, and track completed actions
 * for a household's daily air quality plan.
 */
export function useHouseholdPlan(householdId, { autoGenerate = true, initialLanguage = 'en' } = {}) {
  const isValidId = Boolean(householdId && UUID_REGEX.test(householdId));
  const [language, setLanguage] = useState(initialLanguage);
  const [plan, setPlan] = useState(null);
  const [completedToday, setCompletedToday] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  const fetchPlanAndActions = useCallback(
    async (langOverride) => {
      if (!isValidId) {
        setLoading(false);
        return;
      }
      const targetLang = langOverride || language;
      setLoading(true);
      setError('');

      try {
        const actionsPromise = apiFetch(`/households/${householdId}/actions?days=7`).catch(
          () => ({ data: { today: [] } }),
        );

        let planRes = null;
        try {
          planRes = await apiFetch(
            `/households/${householdId}/plan?language=${encodeURIComponent(targetLang)}`,
          );
        } catch (err) {
          if (err.status === 404 && autoGenerate) {
            setGenerating(true);
            planRes = await apiFetch(`/households/${householdId}/plan`, {
              method: 'POST',
              body: JSON.stringify({ language: targetLang, force: false }),
            });
          } else if (err.status === 404) {
            planRes = { data: null };
          } else {
            throw err;
          }
        }

        const actionsRes = await actionsPromise;
        setPlan(planRes?.data || null);
        setCompletedToday(actionsRes?.data?.today || []);
      } catch (err) {
        setError(err.message || 'Unable to load your daily plan.');
      } finally {
        setGenerating(false);
        setLoading(false);
      }
    },
    [householdId, isValidId, language, autoGenerate],
  );

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchPlanAndActions(language);
    });
    return () => {
      active = false;
    };
  }, [fetchPlanAndActions, language]);

  const regenerate = useCallback(async () => {
    if (!isValidId) return;
    setGenerating(true);
    setError('');
    try {
      const res = await apiFetch(`/households/${householdId}/plan`, {
        method: 'POST',
        body: JSON.stringify({ language, force: true }),
      });
      setPlan(res.data);
    } catch (err) {
      setError(err.message || 'Unable to regenerate plan.');
    } finally {
      setGenerating(false);
    }
  }, [householdId, isValidId, language]);

  const toggleAction = useCallback(
    async (actionKey) => {
      if (!isValidId) return;
      setActionError('');
      const wasDone = completedToday.includes(actionKey);

      // Optimistic update
      setCompletedToday((prev) =>
        wasDone ? prev.filter((k) => k !== actionKey) : [...prev, actionKey],
      );

      try {
        if (wasDone) {
          await apiFetch(`/households/${householdId}/actions/${encodeURIComponent(actionKey)}`, {
            method: 'DELETE',
          });
        } else {
          await apiFetch(`/households/${householdId}/actions`, {
            method: 'POST',
            body: JSON.stringify({ action_key: actionKey }),
          });
        }
      } catch (err) {
        // Rollback on failure
        setCompletedToday((prev) =>
          wasDone ? [...prev, actionKey] : prev.filter((k) => k !== actionKey),
        );
        setActionError(err.message || 'Could not update action status. Please try again.');
      }
    },
    [householdId, isValidId, completedToday],
  );

  return {
    plan,
    completedToday,
    loading,
    generating,
    error,
    actionError,
    language,
    setLanguage,
    regenerate,
    retry: () => fetchPlanAndActions(language),
    toggleAction,
  };
}

