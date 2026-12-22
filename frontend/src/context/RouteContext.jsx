import React, { createContext, useContext, useState, useEffect } from 'react';

const RouteContext = createContext(null);
const STORAGE_KEY = 'rn_active_session_v1';

const EMPTY_SESSION = {
  locationSetId: null,
  locations: [],
  depotId: null,
  matrix: null,
  optimization: null,
  nnResult: null,
  twoOptResult: null,
  geometry: null,
  explanation: null,
  alternatives: null,
  comparison: null,
  simulation: null,
};

export function RouteProvider({ children }) {
  const [session, setSession] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...EMPTY_SESSION, ...JSON.parse(saved) } : EMPTY_SESSION;
    } catch {
      return EMPTY_SESSION;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // ignore storage quota errors
    }
  }, [session]);

  const updateSession = (partial) => {
    setSession((prev) => ({ ...prev, ...partial }));
  };

  const clearSession = () => {
    setSession(EMPTY_SESSION);
    localStorage.removeItem(STORAGE_KEY);
  };

  return (
    <RouteContext.Provider value={{ session, updateSession, clearSession }}>
      {children}
    </RouteContext.Provider>
  );
}

export function useRouteSession() {
  return useContext(RouteContext);
}
