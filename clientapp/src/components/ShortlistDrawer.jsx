import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function ShortlistDrawer() {
  const { savedProjects, shortlistOpen, setShortlistOpen, toggleSaveProject, clearShortlist } = useApp();

  if (!shortlistOpen) return null;

  return (
    <div
      className="modal fade show d-block"
      style={{ backgroundColor: 'rgba(5, 8, 17, 0.72)', backdropFilter: 'blur(8px)', zIndex: 1085 }}
      onClick={() => setShortlistOpen(false)}
    >
      <div className="modal-dialog modal-dialog-centered modal-xl" onClick={(e) => e.stopPropagation()}>
        <div className="modal-content glass-card rounded-4 overflow-hidden border">
          <div className="modal-header border-bottom px-4 py-3 d-flex justify-content-between align-items-center">
            <div>
              <span className="badge-editorial d-inline-block mb-1">Side-by-Side Comparison</span>
              <h5 className="fw-bold font-serif mb-0">Saved Properties Shortlist ({savedProjects.length})</h5>
            </div>
            <div className="d-flex align-items-center gap-2">
              {savedProjects.length > 0 && (
                <button type="button" className="btn btn-sm btn-outline-danger rounded-pill px-3" onClick={clearShortlist}>
                  Clear All
                </button>
              )}
              <button type="button" className="btn-close" onClick={() => setShortlistOpen(false)} aria-label="Close" />
            </div>
          </div>

          <div className="modal-body p-4">
            {savedProjects.length === 0 ? (
              <div className="text-center py-5">
                <i className="bi bi-heart fs-1 text-muted d-block mb-3" />
                <h5 className="fw-bold font-serif">Your Shortlist Is Empty</h5>
                <p className="text-muted small mb-3">
                  Click the heart icon on any project card to save and compare properties side by side.
                </p>
                <Link to="/projects" onClick={() => setShortlistOpen(false)} className="btn btn-primary rounded-pill px-4">
                  Explore Projects
                </Link>
              </div>
            ) : (
              <div className="row g-3">
                {savedProjects.map((p) => (
                  <div key={p.slug} className="col-md-6 col-lg-4">
                    <div className="glass-card p-3 h-100 d-flex flex-column">
                      <div className="position-relative rounded-3 overflow-hidden mb-3" style={{ height: '160px', background: '#0b1322' }}>
                        <img src={p.primaryImage} alt={p.name} className="w-100 h-100" style={{ objectFit: 'contain' }} />
                        <button
                          type="button"
                          onClick={() => toggleSaveProject(p)}
                          className="btn btn-sm btn-danger rounded-circle position-absolute top-0 end-0 m-2"
                          style={{ width: '32px', height: '32px', padding: 0 }}
                          title="Remove from Shortlist"
                        >
                          <i className="bi bi-x-lg" />
                        </button>
                      </div>
                      <div className="d-flex gap-1 mb-2">
                        <span className={`badge badge-status-${(p.statusText || 'Ongoing').toLowerCase()}`}>{p.statusText}</span>
                        <span className="badge bg-primary">{p.propertyType}</span>
                      </div>
                      <h6 className="fw-bold font-serif mb-1">{p.name}</h6>
                      <p className="text-muted small mb-3">{p.address}</p>

                      <div className="small border-top pt-2 mt-auto d-flex flex-column gap-1">
                        {p.facing && (
                          <div>
                            <span className="text-muted">Facing:</span> <strong>{p.facing}</strong>
                          </div>
                        )}
                        {p.storied && (
                          <div>
                            <span className="text-muted">Storied:</span> <strong>{p.storied}</strong>
                          </div>
                        )}
                        {p.handoverDate && (
                          <div>
                            <span className="text-muted">Handover:</span> <strong>{p.handoverDate}</strong>
                          </div>
                        )}
                      </div>

                      <Link
                        to={`/projects/${p.slug}`}
                        onClick={() => setShortlistOpen(false)}
                        className="btn btn-outline-primary btn-sm rounded-pill mt-3 w-100 fw-semibold"
                      >
                        View Full Details
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
