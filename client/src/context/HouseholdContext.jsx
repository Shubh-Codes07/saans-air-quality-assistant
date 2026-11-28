import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../lib/api';
import { useAuth } from './AuthContext';

const HouseholdContext = createContext(null);

export const MAX_HOUSEHOLDS = 3;

/**
 * Hook to access the user's households and CRUD helpers.
 */
export function useHousehold() {
  const ctx = useContext(HouseholdContext);
  if (!ctx) {
    throw new Error('useHousehold must be used within a HouseholdProvider');
  }
  return ctx;
}

/**
 * Provides the authenticated user's households list and CRUD actions.
 */
export function HouseholdProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [households, setHouseholds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const refreshHouseholds = useCallback(async () => {
    if (!user) {
      setHouseholds([]);
      setError(null);
      return [];
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch('/households');
      const list = res.data || [];
      setHouseholds(list);
      return list;
    } catch (err) {
      setError(err.message || 'Unable to load households');
      return [];
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (authLoading) return undefined;
    let active = true;
    Promise.resolve().then(() => {
      if (active) refreshHouseholds();
    });
    return () => {
      active = false;
    };
  }, [authLoading, refreshHouseholds]);

  const createHousehold = useCallback(async (payload) => {
    const res = await apiFetch('/households', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const created = res.data;
    setHouseholds((prev) => [created, ...prev]);
    return created;
  }, []);

  const updateHousehold = useCallback(async (id, payload) => {
    const res = await apiFetch(`/households/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    const updated = res.data;
    setHouseholds((prev) => prev.map((h) => (h.id === id ? updated : h)));
    return updated;
  }, []);

  const deleteHousehold = useCallback(async (id) => {
    await apiFetch(`/households/${id}`, { method: 'DELETE' });
    setHouseholds((prev) => prev.filter((h) => h.id !== id));
  }, []);

  const value = {
    households,
    loading,
    error,
    canAddHousehold: households.length < MAX_HOUSEHOLDS,
    refreshHouseholds,
    createHousehold,
    updateHousehold,
    deleteHousehold,
  };

  return <HouseholdContext.Provider value={value}>{children}</HouseholdContext.Provider>;
}
