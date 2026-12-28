import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';
import ProjectCard from '../components/ProjectCard';

export default function LivingPage() {
  const { siteContent } = useApp();
  const cms = siteContent?.living || {};
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api
      .getLiving()
      .then((res) => {
        if (active) setProjects(res.projects || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load projects.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <section className="py-5 border-bottom position-relative overflow-hidden">
        <div className="container py-lg-5">
          <div className="row align-items-center g-5">
            <div className="col-lg-7" data-aos="fade-right">
              <div className="d-inline-flex align-items-center gap-2 mb-3 px-3 py-1 rounded-pill bg-success bg-opacity-10 text-success border border-success border-opacity-25 small fw-bold">
                <i className="bi bi-patch-check-fill" /> {cms.Hero_Badge || 'A Sister Concern of Recent Group'}
              </div>
              <h1 className="display-3 fw-bold font-serif mb-2 text-body">{cms.Hero_Title || 'Recent Living Ltd.'}</h1>
              <p className="display-6 text-success fst-italic font-serif mb-4">{cms.Hero_Tagline || 'Better Lifestyle…'}</p>
              <p className="lead text-muted mb-5 lh-lg">
                {cms.Hero_Description || "Creating thoughtfully designed homes and commercial spaces across Bangladesh that enrich people's lives and contribute to thriving communities through quality, trust, and lasting value."}
              </p>
              <div className="d-flex flex-wrap gap-3">
                <Link to="/projects?sisterConcern=Recent%20Living%20Ltd" className="btn btn-success btn-lg rounded-pill px-4 py-3 shadow-sm">
                  View Living Projects
                </Link>
                <Link to="/contact" className="btn btn-outline-success btn-lg rounded-pill px-4 py-3">
                  Joint Venture Inquiry
                </Link>
              </div>
            </div>

            <div className="col-lg-5 text-center" data-aos="zoom-in">
              <div className="glass-card p-4 p-lg-5 shadow-lg">
                <img
                  src="/images/logo.png"
                  alt="Recent Living Ltd Logo"
                  className="img-fluid mb-3 brand-logo-img brand-logo-light"
                  style={{ maxHeight: '220px', objectFit: 'contain' }}
                />
                <img
                  src="/images/logo-dark.png"
                  alt="Recent Living Ltd Logo"
                  className="img-fluid mb-3 brand-logo-img brand-logo-dark"
                  style={{ maxHeight: '220px', objectFit: 'contain' }}
                />
                <div className="border-top pt-3 mt-3">
                  <h5 className="fw-bold font-serif mb-1">Recent Living Ltd.</h5>
                  <small className="text-success fw-bold text-uppercase tracking-wider">Better Lifestyle…</small>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-5">
        <div className="container py-lg-4">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-5">
            <div>
              <span className="badge-editorial d-inline-block mb-2">Residential &amp; Commercial</span>
              <h2 className="display-5 fw-bold font-serif">Recent Living Ltd. Projects</h2>
              <p className="text-muted mb-0">Thoughtfully designed homes in Bangladesh&apos;s most sought-after neighborhoods.</p>
            </div>
          </div>

          {loading ? (
            <div className="glass-card p-5 text-center text-muted">Loading Recent Living Ltd projects...</div>
          ) : error ? (
            <div className="alert alert-danger">{error}</div>
          ) : projects.length === 0 ? (
            <div className="glass-card p-5 text-center text-muted">No projects available right now.</div>
          ) : (
            <div className="row g-4">
              {projects.map((p, idx) => (
                <ProjectCard key={p.id} project={p} accent="success" delay={idx * 60} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
