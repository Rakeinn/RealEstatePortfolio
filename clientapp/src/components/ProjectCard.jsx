import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function ProjectCard({ project, accent = 'primary', delay = 0 }) {
  const { isSaved, toggleSaveProject } = useApp();
  const saved = isSaved(project.slug);
  const statusClass = (project.statusText || 'Ongoing').toLowerCase();
  const features = (project.structuralFeatures || '')
    .split(/[,;|]/)
    .map((f) => f.trim())
    .filter(Boolean)
    .slice(0, 3);

  return (
    <div className="col-md-6 col-lg-4 project-card-fade" style={{ animationDelay: `${Math.min(delay, 240)}ms` }}>
      <div className="card h-100 glass-card glass-card-hover overflow-hidden d-flex flex-column project-card-modern">
        <div className="project-card-image-wrap position-relative overflow-hidden">
          <img
            src={project.primaryImage || '/images/hero/slide-1.jpg'}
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
        </div>

        <div className="card-body p-4 d-flex flex-column">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-1 mb-2">
            <span className="badge bg-secondary bg-opacity-10 text-body border small">
              {project.sisterConcern || 'Recent Properties Ltd'}
            </span>
            {project.handoverDate && (
              <span className="text-muted small text-nowrap">
                <i className="bi bi-calendar-check me-1" />
                {project.handoverDate}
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

          <div className="mt-auto pt-3 border-top d-flex justify-content-between align-items-center gap-2">
            <span className={`text-${accent} fw-semibold small d-inline-flex align-items-center gap-1`}>
              <span>View Project Details</span>
              <i className="bi bi-arrow-right" />
            </span>
            <button
              type="button"
              className={`btn btn-sm rounded-circle d-inline-flex align-items-center justify-content-center ${
                saved ? 'btn-danger text-white' : 'btn-outline-secondary'
              }`}
              style={{ width: '36px', height: '36px', padding: 0, position: 'relative', zIndex: 2 }}
              title={saved ? 'Remove from Favorites' : 'Save to Favorites'}
              aria-label={saved ? 'Remove from Favorites' : 'Save to Favorites'}
              aria-pressed={saved}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleSaveProject(project);
              }}
            >
              <i className={`bi ${saved ? 'bi-heart-fill' : 'bi-heart'}`} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
