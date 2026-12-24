import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import CommandPaletteModal from './CommandPaletteModal';
import QuickViewModal from './QuickViewModal';
import ShortlistDrawer from './ShortlistDrawer';

export default function Layout({ children }) {
  const {
    theme,
    toggleTheme,
    user,
    logout,
    toasts,
    savedProjects,
    setCmdOpen,
    setShortlistOpen,
  } = useApp();
  const [scrolled, setScrolled] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [showBackTop, setShowBackTop] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
    if (window.AOS) {
      window.AOS.init({ duration: 750, easing: 'ease-out-cubic', once: true, offset: 50 });
      setTimeout(() => window.AOS.refresh(), 100);
    }
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || document.documentElement.scrollTop;
      const docH = document.documentElement.scrollHeight - document.documentElement.clientHeight;
      setScrolled(y > 30);
      setShowBackTop(y > 420);
      if (docH > 0) setScrollPct(Math.min(100, Math.max(0, (y / docH) * 100)));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <>
      <div id="scrollProgressBar" className="scroll-progress-bar" style={{ width: `${scrollPct}%` }} aria-hidden="true" />

      <div className="ambient-aurora-bg" aria-hidden="true">
        <div className="aurora-orb aurora-orb-1" />
        <div className="aurora-orb aurora-orb-2" />
        <div className="aurora-orb aurora-orb-3" />
      </div>

      {/* Global Toast Notifications */}
      <div className="toast-glass-container" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast-glass-item glass-card border-${t.type === 'danger' ? 'danger' : 'primary'}`}>
            <i
              className={`bi ${
                t.type === 'success'
                  ? 'bi-check-circle-fill text-success'
                  : t.type === 'danger'
                  ? 'bi-exclamation-triangle-fill text-danger'
                  : 'bi-info-circle-fill text-primary'
              } fs-5`}
            />
            <span className="small fw-semibold">{t.message}</span>
          </div>
        ))}
      </div>

      {/* Navbar */}
      <nav className={`navbar navbar-expand-lg glass-nav sticky-top py-3 ${scrolled ? 'navbar-scrolled' : ''}`}>
        <div className="container">
          <Link className="navbar-brand d-flex align-items-center gap-2 text-decoration-none text-body" to="/">
            <img
              src="/images/logo.png"
              alt="Recent Living Ltd Logo"
              style={{ height: '54px', width: 'auto', objectFit: 'contain' }}
              className="brand-logo-img brand-logo-light"
            />
            <img
              src="/images/logo-dark.png"
              alt="Recent Living Ltd Logo"
              style={{ height: '54px', width: 'auto', objectFit: 'contain' }}
              className="brand-logo-img brand-logo-dark"
            />
            <span className="fw-bold tracking-wider fs-5 lh-1">
              <span className="text-primary">RECENT</span> <span className="text-success">LIVING LTD</span>
            </span>
          </Link>

          <button
            className="navbar-toggler border-0"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbarMain"
            aria-controls="navbarMain"
            aria-expanded="false"
            aria-label="Toggle navigation"
          >
            <i className="bi bi-list fs-2" />
          </button>

          <div className="collapse navbar-collapse" id="navbarMain">
            <ul className="navbar-nav mx-auto mb-2 mb-lg-0 gap-lg-2">
              <li className="nav-item">
                <NavLink className={({ isActive }) => `nav-link rounded-pill ${isActive ? 'active' : ''}`} end to="/">
                  Home
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className={({ isActive }) => `nav-link rounded-pill ${isActive ? 'active' : ''}`} to="/projects">
                  Projects
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className={({ isActive }) => `nav-link rounded-pill ${isActive ? 'active' : ''}`} to="/about">
                  About Us
                </NavLink>
              </li>
              <li className="nav-item">
                <NavLink className={({ isActive }) => `nav-link rounded-pill ${isActive ? 'active' : ''}`} to="/contact">
                  Contact
                </NavLink>
              </li>
            </ul>

            <div className="d-flex align-items-center gap-2 mt-3 mt-lg-0 flex-wrap">
              {/* Quick Finder Command Palette Trigger */}
              <button
                type="button"
                id="cmdPaletteBtn"
                onClick={() => setCmdOpen(true)}
                className="btn btn-outline-secondary rounded-pill px-3 py-2 d-inline-flex align-items-center gap-2 small"
                title="Quick Search (Ctrl+K)"
              >
                <i className="bi bi-search" />
                <span className="d-none d-xl-inline">Search</span>
                <kbd className="cmd-kbd d-none d-xl-inline">Ctrl K</kbd>
              </button>

              {/* Saved Shortlist Button */}
              <button
                type="button"
                id="shortlistTriggerBtn"
                onClick={() => setShortlistOpen(true)}
                className="btn btn-outline-secondary rounded-circle position-relative d-flex align-items-center justify-content-center"
                title="Saved Properties Shortlist"
                style={{ width: '40px', height: '40px', padding: 0 }}
              >
                <i className={`bi ${savedProjects.length > 0 ? 'bi-heart-fill text-danger' : 'bi-heart'}`} />
                {savedProjects.length > 0 && (
                  <span
                    className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
                    style={{ fontSize: '10px' }}
                  >
                    {savedProjects.length}
                  </span>
                )}
              </button>

              {/* Dark / Light Mode Toggle */}
              <button
                id="themeToggleBtn"
                onClick={toggleTheme}
                className="btn btn-outline-secondary rounded-circle d-flex align-items-center justify-content-center"
                type="button"
                title="Toggle Dark / Light Mode"
                style={{ width: '40px', height: '40px', padding: 0 }}
              >
                <i id="themeIcon" className={`bi ${theme === 'dark' ? 'bi-sun-fill' : 'bi-moon-stars-fill'}`} />
              </button>

              {user?.isAuthenticated ? (
                <div className="dropdown">
                  <button
                    className="btn btn-primary rounded-pill px-3 py-2 dropdown-toggle d-flex align-items-center gap-2"
                    type="button"
                    data-bs-toggle="dropdown"
                  >
                    <i className="bi bi-person-fill-gear" />
                    <span>Admin</span>
                  </button>
                  <ul className="dropdown-menu dropdown-menu-end glass-card p-2 shadow-lg">
                    <li>
                      <Link className="dropdown-item rounded-2 py-2" to="/admin">
                        <i className="bi bi-speedometer2 me-2" />Dashboard &amp; CRUD
                      </Link>
                    </li>
                    <li>
                      <hr className="dropdown-divider" />
                    </li>
                    <li>
                      <button type="button" onClick={handleLogout} className="dropdown-item rounded-2 py-2 text-danger">
                        <i className="bi bi-box-arrow-right me-2" />Sign Out
                      </button>
                    </li>
                  </ul>
                </div>
              ) : (
                <Link
                  className="btn btn-primary rounded-pill px-4 py-2 small fw-semibold shadow-sm d-inline-flex align-items-center gap-2"
                  to="/login"
                >
                  <i className="bi bi-box-arrow-in-right" />
                  <span>Log in</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main role="main" className="flex-grow-1">
        {children}
      </main>

      {/* Simplified Human-Crafted Footer */}
      <footer className="glass-nav border-top mt-5 py-5 site-footer">
        <div className="container">
          <div className="row g-4 justify-content-between align-items-start">
            <div className="col-lg-5 col-md-6">
              <Link className="d-inline-flex align-items-center gap-3 text-decoration-none text-body mb-3" to="/">
                <img
                  src="/images/logo.png"
                  alt="Recent Living Ltd Logo"
                  style={{ height: '60px', width: 'auto', objectFit: 'contain' }}
                  className="brand-logo-img brand-logo-light"
                />
                <img
                  src="/images/logo-dark.png"
                  alt="Recent Living Ltd Logo"
                  style={{ height: '60px', width: 'auto', objectFit: 'contain' }}
                  className="brand-logo-img brand-logo-dark"
                />
                <div>
                  <span className="fw-bold fs-5 tracking-wider lh-1 d-block">
                    <span className="text-primary">RECENT</span> <span className="text-success">LIVING LTD</span>
                  </span>
                  <small className="text-muted" style={{ fontSize: '11px' }}>
                    Recent Living Ltd. &bull; <em>Better Lifestyle…</em>
                  </small>
                </div>
              </Link>
              <p className="text-muted small pe-lg-4 lh-lg mb-3">
                Creating thoughtfully designed homes and commercial spaces across Bangladesh that enrich people&apos;s lives and contribute to better communities through quality, trust, and lasting value.
              </p>
              <div className="d-flex flex-wrap gap-2">
                <span className="badge bg-body border text-muted py-2 px-3 small">
                  <i className="bi bi-geo-alt-fill text-danger me-1" />Dhaka, Bangladesh
                </span>
              </div>
            </div>

            <div className="col-lg-3 col-6">
              <h6 className="fw-bold text-uppercase small tracking-wider mb-3 font-serif">Quick Links</h6>
              <ul className="list-unstyled small d-flex flex-column gap-2 text-muted mb-0">
                <li>
                  <Link className="text-muted text-decoration-none footer-link" to="/">
                    <i className="bi bi-chevron-right small me-1" />Home
                  </Link>
                </li>
                <li>
                  <Link className="text-muted text-decoration-none footer-link" to="/projects">
                    <i className="bi bi-chevron-right small me-1" />Our Projects
                  </Link>
                </li>
                <li>
                  <Link className="text-muted text-decoration-none footer-link" to="/about">
                    <i className="bi bi-chevron-right small me-1" />About Us
                  </Link>
                </li>
                <li>
                  <Link className="text-muted text-decoration-none footer-link" to="/recent-living">
                    <i className="bi bi-chevron-right small me-1" />Recent Living Ltd.
                  </Link>
                </li>
                <li>
                  <Link className="text-muted text-decoration-none footer-link" to="/contact">
                    <i className="bi bi-chevron-right small me-1" />Contact Us
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-lg-3 col-6">
              <h6 className="fw-bold text-uppercase small tracking-wider mb-3 font-serif">Connect</h6>
              <p className="text-muted small mb-3">
                Interested in apartments or transparent Joint Venture landowner partnerships?
              </p>
              <Link
                to="/contact"
                className="btn btn-primary rounded-pill px-4 py-2 small fw-semibold shadow-sm d-inline-flex align-items-center gap-2"
              >
                <i className="bi bi-envelope-fill" />
                <span>Contact Us</span>
              </Link>
            </div>
          </div>

          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center border-top pt-4 mt-5 text-muted small">
            <p className="mb-0">
              &copy; {new Date().getFullYear()} Recent Living Ltd. (Tagline: <em>Better Lifestyle…</em>). All Rights Reserved.
            </p>
            <div className="mt-2 mt-sm-0 d-flex align-items-center gap-3">
              <span className="text-muted small">Dhaka, Bangladesh</span>
              <Link to="/login" className="text-muted text-decoration-none small" style={{ opacity: 0.6 }} title="Admin & Staff Login">
                <i className="bi bi-lock me-1" />Staff
              </Link>
            </div>
          </div>
        </div>
      </footer>

      <button
        type="button"
        id="backToTopBtn"
        className={`back-to-top-glass ${showBackTop ? 'visible' : ''}`}
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        title="Back to Top"
        aria-label="Back to Top"
      >
        <i className="bi bi-arrow-up" />
      </button>

      {/* Global Interactive Modals */}
      <CommandPaletteModal />
      <QuickViewModal />
      <ShortlistDrawer />
    </>
  );
}
