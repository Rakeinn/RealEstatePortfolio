import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function ProjectCard({ project, accent = 'primary', delay = 0 }) {
  const { isSaved, toggleSaveProject, setQuickViewSlug } = useApp();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const statusClass = (project.statusText || 'Ongoing').toLowerCase();
  const features = (project.structuralFeatures || '')
    .split(/[,;|]/)
    .map((f) => f.trim())
    .filter(Boolean)
    .slice(0, 3);

  const saved = isSaved(project.slug);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    e.currentTarget.style.setProperty('--mouse-x', `${x}px`);
    e.currentTarget.style.setProperty('--mouse-y', `${y}px`);

    // Subtle 3D magnetic tilt (+/- 4 degrees)
    const ry = ((x / rect.width) - 0.5) * 8;
    const rx = ((y / rect.height) - 0.5) * -8;
    setTilt({ rx, ry });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0 });
  };

  return (
    <div className="col-md-6 col-lg-4" data-aos="fade-up" data-aos-delay={delay}>
      <div
        className="card h-100 glass-card glass-card-hover overflow-hidden d-flex flex-column project-card-modern project-card-3d"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          transform:
            tilt.rx === 0 && tilt.ry === 0
              ? undefined
              : `perspective(1000px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateY(-6px)`,
        }}
      >
        <div className="project-card-image-wrap position-relative overflow-hidden">
          <img
            src={project.primaryImage || '/images/properties/lumina-1.svg'}
            alt={project.name}
            className="w-100 h-100 project-card-img"
            loading="lazy"
          />
          <div className="position-absolute top-0 start-0 m-3">
            <span className={`badge badge-status-${statusClass} shadow-sm`}>{project.statusText}</span>
          </div>
          <div className="position-absolute top-0 end-0 m-3 d-flex gap-1">
            <span className={`badge bg-${accent} bg-opacity-90 text-white shadow-sm fw-semibold`}>
              {project.propertyType || 'Residential'}
            </span>
          </div>

          {/* Interactive Quick Preview & Save Buttons */}
          <div className="position-absolute bottom-0 end-0 m-3 d-flex gap-2" style={{ zIndex: 4 }}>
            <button
              type="button"
              className="card-action-glass-btn"
              title="Quick Preview"
              aria-label="Quick Preview"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setQuickViewSlug(project.slug);
              }}
            >
              <i className="bi bi-eye-fill" />
            </button>
            <button
              type="button"
              className={`card-action-glass-btn ${saved ? 'active-saved' : ''}`}
              title={saved ? 'Remove from Shortlist' : 'Save to Shortlist'}
              aria-label="Save to Shortlist"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleSaveProject(project);
              }}
            >
              <i className={`bi ${saved ? 'bi-heart-fill text-danger' : 'bi-heart'}`} />
            </button>
          </div>
        </div>

        <div className="card-body p-4 d-flex flex-column">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <span className="badge bg-secondary bg-opacity-10 text-body border small">
              {project.sisterConcern || 'Recent Properties Ltd'}
            </span>
            {project.completionYear && (
              <span className="text-muted small">
                <i className="bi bi-calendar3 me-1" />Est. {project.completionYear}
              </span>
            )}
          </div>

          <h5 className="card-title fw-bold font-serif mb-2 fs-5">
            <Link to={`/projects/${project.slug}`} className="text-decoration-none text-body stretched-link">
              {project.name}
            </Link>
          </h5>
          <p className="text-muted small mb-3">
            <i className={`bi bi-geo-alt me-1 text-${accent}`} />
            {project.address}
          </p>

          {features.length > 0 && (
            <div className="d-flex flex-wrap gap-1 mb-4">
              {features.map((feat, idx) => (
                <span
                  key={idx}
                  className="badge bg-secondary bg-opacity-10 text-body border border-secondary border-opacity-10 small fw-normal"
                >
                  {feat}
                </span>
              ))}
            </div>
          )}

          <div className="mt-auto pt-3 border-top d-flex justify-content-between align-items-center">
            <span className={`text-${accent} fw-semibold small d-inline-flex align-items-center gap-1`}>
              View Project Details
            </span>
            <span
              className={`btn btn-outline-${accent} btn-sm rounded-circle d-inline-flex align-items-center justify-content-center`}
              style={{ width: '36px', height: '36px', padding: 0 }}
            >
              <i className="bi bi-arrow-right" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
