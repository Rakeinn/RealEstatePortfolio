import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../api/client';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const [user, setUser] = useState({ isAuthenticated: false, loading: true });
  const [toasts, setToasts] = useState([]);
  const [savedSlugs, setSavedSlugs] = useState(() => {
    try {
      const raw = localStorage.getItem('saved_project_slugs');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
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

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const logout = async () => {
    try {
      await api.logout();
      notify('Signed out successfully', 'info');
    } finally {
      setUser({ isAuthenticated: false, loading: false });
    }
  };

  const isSaved = useCallback((slug) => savedSlugs.includes(slug), [savedSlugs]);

  const toggleSaveProject = useCallback(
    (project) => {
      if (!project?.slug) return;
      setSavedSlugs((prev) => {
        const exists = prev.includes(project.slug);
        const next = exists ? prev.filter((s) => s !== project.slug) : [...prev, project.slug];
        try {
          localStorage.setItem('saved_project_slugs', JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        notify(
          exists
            ? `Removed ${project.name || 'project'} from favorites`
            : `Saved ${project.name || 'project'} to favorites`,
          exists ? 'info' : 'success'
        );
        return next;
      });
    },
    [notify]
  );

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
        savedSlugs,
        isSaved,
        toggleSaveProject,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
