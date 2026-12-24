import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../api/client';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');
  const [user, setUser] = useState({ isAuthenticated: false, loading: true });

  // Persistent Saved Projects Shortlist
  const [savedProjects, setSavedProjects] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('recent_saved_projects') || '[]');
    } catch {
      return [];
    }
  });

  // Global Toasts
  const [toasts, setToasts] = useState([]);

  // Global Command Palette & Drawers
  const [cmdOpen, setCmdOpen] = useState(false);
  const [shortlistOpen, setShortlistOpen] = useState(false);
  const [quickViewSlug, setQuickViewSlug] = useState(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('recent_saved_projects', JSON.stringify(savedProjects));
  }, [savedProjects]);

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'));

  const notify = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const isSaved = useCallback(
    (slug) => savedProjects.some((p) => p.slug === slug),
    [savedProjects]
  );

  const toggleSaveProject = useCallback(
    (project) => {
      setSavedProjects((prev) => {
        const exists = prev.some((p) => p.slug === project.slug);
        if (exists) {
          notify(`Removed "${project.name}" from shortlist`, 'info');
          return prev.filter((p) => p.slug !== project.slug);
        }
        notify(`Saved "${project.name}" to your shortlist`, 'success');
        return [
          ...prev,
          {
            id: project.id,
            name: project.name,
            slug: project.slug,
            address: project.address,
            statusText: project.statusText,
            propertyType: project.propertyType,
            sisterConcern: project.sisterConcern,
            primaryImage: project.primaryImage,
            handoverDate: project.handoverDate,
            facing: project.facing,
            storied: project.storied,
          },
        ];
      });
    },
    [notify]
  );

  const clearShortlist = useCallback(() => {
    setSavedProjects([]);
    notify('Cleared saved projects shortlist', 'info');
  }, [notify]);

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

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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
        savedProjects,
        isSaved,
        toggleSaveProject,
        clearShortlist,
        cmdOpen,
        setCmdOpen,
        shortlistOpen,
        setShortlistOpen,
        quickViewSlug,
        setQuickViewSlug,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
