import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../api/client';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const [user, setUser] = useState({ isAuthenticated: false, loading: true });

  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  const refreshAuth = useCallback(async () => {
    try {
      const res = await api.me();
      setUser({ ...res, loading: false });
    } catch {
      setUser({ isAuthenticated: false, loading: false });
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const logout = async () => {
    try {
      await api.logout();
    } finally {
      setUser({ isAuthenticated: false, loading: false });
    }
  };

  return (
    <AppContext.Provider value={{ theme, toggleTheme, user, setUser, refreshAuth, logout }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
