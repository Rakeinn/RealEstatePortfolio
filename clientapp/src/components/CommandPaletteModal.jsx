import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';

export default function CommandPaletteModal() {
  const { cmdOpen, setCmdOpen, toggleTheme, theme, setShortlistOpen, savedProjects } = useApp();
  const [query, setQuery] = useState('');
  const [projects, setProjects] = useState([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (cmdOpen && projects.length === 0) {
      api.getProjects().then((r) => setProjects(r.projects || [])).catch(console.error);
    }
    if (cmdOpen) {
      setQuery('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [cmdOpen, projects.length]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const projectItems = projects
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          (p.address || '').toLowerCase().includes(q) ||
          (p.propertyType || '').toLowerCase().includes(q) ||
          (p.sisterConcern || '').toLowerCase().includes(q)
      )
      .slice(0, 6)
      .map((p) => ({
        id: `proj-${p.id}`,
        title: p.name,
        subtitle: `${p.propertyType} • ${p.address || 'Dhaka'}`,
        badge: p.statusText,
        icon: 'bi-building',
        image: p.primaryImage,
        action: () => navigate(`/projects/${p.slug}`),
      }));

    const navActions = [
      {
        id: 'nav-projects',
        title: 'Browse All Projects',
        subtitle: 'Explore Residential, Commercial & Mix portfolio',
        icon: 'bi-grid-fill',
        action: () => navigate('/projects'),
      },
      {
        id: 'nav-about',
        title: 'About Recent Living Ltd.',
        subtitle: 'Vision, mission & corporate commitments',
        icon: 'bi-info-circle-fill',
        action: () => navigate('/about'),
      },
      {
        id: 'nav-contact',
        title: 'Contact & Joint Venture Inquiry',
        subtitle: 'Reach our Dhaka corporate tower team',
        icon: 'bi-envelope-fill',
        action: () => navigate('/contact'),
      },
      {
        id: 'act-shortlist',
        title: `Compare Saved Shortlist (${savedProjects.length})`,
        subtitle: 'View and compare your saved properties side by side',
        icon: 'bi-heart-fill',
        action: () => setShortlistOpen(true),
      },
      {
        id: 'act-theme',
        title: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`,
        subtitle: 'Toggle liquid glass appearance',
        icon: theme === 'dark' ? 'bi-sun-fill' : 'bi-moon-stars-fill',
        action: () => toggleTheme(),
      },
    ].filter((a) => !q || a.title.toLowerCase().includes(q) || a.subtitle.toLowerCase().includes(q));

    return [...projectItems, ...navActions];
  }, [projects, query, navigate, theme, toggleTheme, savedProjects.length, setShortlistOpen]);

  useEffect(() => {
    if (!cmdOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setCmdOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => (items.length ? (i + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[activeIdx]) {
        e.preventDefault();
        items[activeIdx].action();
        setCmdOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cmdOpen, items, activeIdx, setCmdOpen]);

  if (!cmdOpen) return null;

  return (
    <div
      className="cmd-palette-backdrop"
      onClick={() => setCmdOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Global Search Palette"
    >
      <div className="cmd-palette-card glass-card shadow-lg" onClick={(e) => e.stopPropagation()}>
        <div className="d-flex align-items-center gap-3 px-4 py-3 border-bottom">
          <i className="bi bi-search text-primary fs-5" />
          <input
            ref={inputRef}
            type="text"
            className="cmd-palette-input flex-grow-1"
            placeholder="Search projects, Uttara, Gulshan, Residential, Mix, or actions..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
          />
          <kbd className="cmd-kbd">ESC</kbd>
        </div>

        <div className="cmd-palette-results p-2">
          {items.length === 0 ? (
            <div className="text-center text-muted py-4 small">No matching projects or actions found.</div>
          ) : (
            items.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`cmd-result-item w-100 text-start d-flex align-items-center gap-3 px-3 py-2 rounded-3 border-0 ${
                  idx === activeIdx ? 'active' : ''
                }`}
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => {
                  item.action();
                  setCmdOpen(false);
                }}
              >
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.title}
                    className="rounded-2 flex-shrink-0"
                    style={{ width: '44px', height: '34px', objectFit: 'cover' }}
                  />
                ) : (
                  <span className="cmd-icon-box flex-shrink-0">
                    <i className={`bi ${item.icon}`} />
                  </span>
                )}
                <div className="flex-grow-1 overflow-hidden">
                  <div className="fw-semibold text-truncate">{item.title}</div>
                  <div className="small text-muted text-truncate">{item.subtitle}</div>
                </div>
                {item.badge && (
                  <span className={`badge badge-status-${item.badge.toLowerCase()} flex-shrink-0`}>
                    {item.badge}
                  </span>
                )}
                <i className="bi bi-arrow-return-left text-muted small opacity-50" />
              </button>
            ))
          )}
        </div>

        <div className="px-4 py-2 border-top d-flex justify-content-between align-items-center small text-muted">
          <span>
            <kbd className="cmd-kbd me-1">↑</kbd>
            <kbd className="cmd-kbd me-1">↓</kbd> navigate &bull; <kbd className="cmd-kbd mx-1">Enter</kbd> open
          </span>
          <span className="text-primary fw-semibold">Recent Living Quick Finder</span>
        </div>
      </div>
    </div>
  );
}
