import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../api/client';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const [user, setUser] = useState({ isAuthenticated: false, loading: true });
  const [toasts, setToasts] = useState([]);
  const [siteContent, setSiteContent] = useState({
    home: {},
    about: {},
    contact: {},
    living: {},
    footer: {},
  });
  const [homeData, setHomeData] = useState({
    recentProjects: [],
    totalProjectsCount: 0,
    completedProjectsCount: 0,
    ongoingProjectsCount: 0,
    upcomingProjectsCount: 0,
    content: {},
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  const notify = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await api.me();
      setUser({ ...res, loading: false });
    } catch {
      setUser({ isAuthenticated: false, loading: false });
    }
  }, []);

  const refreshSiteContent = useCallback(async () => {
    try {
      const res = await api.getHome();
      setHomeData(res);
      setSiteContent({
        home: res.content || {},
        about: res.aboutContent || {},
        contact: res.contactContent || {},
        living: res.livingContent || {},
        footer: res.footerContent || {},
      });
    } catch {
      // Keep fallback defaults if offline
    }
  }, []);

  useEffect(() => {
    refreshAuth();
    refreshSiteContent();
  }, [refreshAuth, refreshSiteContent]);

  const logout = async () => {
    try {
      await api.logout();
      notify('Signed out successfully', 'info');
    } finally {
      setUser({ isAuthenticated: false, loading: false });
    }
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        user,
        setUser,
        refreshAuth,
        logout,
        toasts,
        notify,
        siteContent,
        homeData,
        refreshSiteContent,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
