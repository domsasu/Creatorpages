import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useFeature } from './VersionContext';

const STORAGE_KEY = 'prototype-auth-logged-in';

interface AuthContextValue {
  isLoggedIn: boolean;
  login: () => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue>({
  isLoggedIn: true,
  login: () => {},
  logout: () => {},
});

/**
 * Auth state for the prototype.
 *
 * V1 (loggedOutFlow flag absent): always logged in — the existing personalized
 * experience boots straight in.
 *
 * V2 (loggedOutFlow flag set): respects a persisted login flag, defaulting to
 * logged-out so the marketing landing + sign-in flow are reachable.
 */
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const loggedOutFlowOn = useFeature('loggedOutFlow') === true;

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    if (!loggedOutFlowOn) return true;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'true') return true;
      if (stored === 'false') return false;
    } catch {
      /* ignore */
    }
    return false;
  });

  // When the version flag toggles, recompute the default. V1→V2 should drop
  // the user out (so they can see the logged-out flow); V2→V1 should sign back in.
  useEffect(() => {
    if (!loggedOutFlowOn) {
      setIsLoggedIn(true);
      return;
    }
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'true') setIsLoggedIn(true);
      else if (stored === 'false') setIsLoggedIn(false);
      else setIsLoggedIn(false);
    } catch {
      setIsLoggedIn(false);
    }
  }, [loggedOutFlowOn]);

  useEffect(() => {
    if (!loggedOutFlowOn) return;
    try {
      localStorage.setItem(STORAGE_KEY, String(isLoggedIn));
    } catch {
      /* ignore */
    }
  }, [isLoggedIn, loggedOutFlowOn]);

  const login = useCallback(() => setIsLoggedIn(true), []);
  const logout = useCallback(() => setIsLoggedIn(false), []);

  const value = useMemo(
    () => ({ isLoggedIn, login, logout }),
    [isLoggedIn, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
