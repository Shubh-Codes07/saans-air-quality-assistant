import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * Signs in as an anonymous guest for the demo flow and navigates to /dashboard,
 * falling back to /login if guest sign-in fails.
 *
 * @returns {{ startDemo: (options?: { skipIfAuthenticated?: boolean }) => Promise<void>, isStartingDemo: boolean }}
 */
export function useGuestDemo() {
  const { user, signInAsGuest } = useAuth();
  const navigate = useNavigate();
  const [isStartingDemo, setIsStartingDemo] = useState(false);

  const startDemo = useCallback(
    async ({ skipIfAuthenticated = false } = {}) => {
      if (skipIfAuthenticated && user) {
        navigate('/dashboard');
        return;
      }
      setIsStartingDemo(true);
      try {
        await signInAsGuest();
        navigate('/dashboard');
      } catch {
        navigate('/login');
      } finally {
        setIsStartingDemo(false);
      }
    },
    [user, signInAsGuest, navigate],
  );

  return { startDemo, isStartingDemo };
}

