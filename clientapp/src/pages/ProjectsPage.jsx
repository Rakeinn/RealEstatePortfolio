import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api/client';
import ProjectCard from '../components/ProjectCard';

export default function ProjectsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(searchParams.get('searchTerm') || '');
  const [propertyType, setPropertyType] = useState(searchParams.get('propertyType') || '');
  const [sisterConcern, setSisterConcern] = useState(searchParams.get('sisterConcern') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'newest');

  const [projects, setProjects] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [concerns, setConcerns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);

  // Sync external URL query changes (e.g. from navbar search bar)
  useEffect(() => {
    const qsSearch = searchParams.get('searchTerm') || '';
    const qsType = searchParams.get('propertyType') || '';
    const qsConcern = searchParams.get('sisterConcern') || '';
    const qsStatus = searchParams.get('status') || '';
    const qsSort = searchParams.get('sortBy') || 'newest';

    setSearchTerm(qsSearch);
    setPropertyType(qsType);
    setSisterConcern(qsConcern);
    setStatus(qsStatus);
    setSortBy(qsSort);
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.getProjects({ searchTerm, propertyType, sisterConcern, status, sortBy });
        if (!active) return;
        setProjects(res.projects || []);
        setTotalCount(res.totalCount ?? res.count ?? 0);
        setConcerns(res.availableSisterConcerns || []);
        setHasLoadedOnce(true);
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchTerm, propertyType, sisterConcern, status, sortBy]);

  const resetFilters = () => {
    setSearchTerm('');
    setPropertyType('');
    setSisterConcern('');
    setStatus('');
    setSortBy('newest');
    if (searchParams.toString()) {
      setSearchParams({}, { replace: true });
    }
  };

  const hasActiveFilter = Boolean(searchTerm || propertyType || sisterConcern || status || sortBy !== 'newest');

  return (
    <>
      <section className="py-5 border-bottom">
        <div className="container py-lg-3">
          <span className="badge-editorial d-inline-block mb-2">Recent Group Portfolio</span>
          <h1 className="display-5 fw-bold mb-1 font-serif">Developments &amp; Architectural Works</h1>
          <p className="text-muted mb-0">
            Explore master projects by Recent Properties Ltd, Recent Living Ltd, and Recent Living Interior.
          </p>
        </div>
      </section>

      <section className="py-4">
        <div className="container">
          <div className="glass-card p-3 p-md-4 mb-4 shadow-sm projects-filter-bar">
            <div className="row g-3 align-items-center">
              <div className="col-12 col-lg-4">
                <div className="projects-search-group">
                  <i className="bi bi-search text-muted flex-shrink-0" />
                  <input
                    type="text"
                    placeholder="Search project, area, or feature..."
                    aria-label="Search projects"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      onClick={() => setSearchTerm('')}
                      className="btn btn-sm p-0 border-0 text-muted flex-shrink-0"
                      aria-label="Clear search"
                      title="Clear search"
                    >
                      <i className="bi bi-x-circle-fill" />
                    </button>
                  )}
                </div>
              </div>

              <div className="col-6 col-md-3 col-lg-2">
                <select
                  className="form-select"
                  aria-label="Filter by category"
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value)}
                >
                  <option value="">All Categories</option>
                  <option value="Residential">Residential</option>
                  <option value="Commercial">Commercial</option>
                  <option value="Mix">Mix</option>
                </select>
              </div>

              <div className="col-6 col-md-3 col-lg-2">
                <select
                  className="form-select"
                  aria-label="Filter by sister concern"
                  value={sisterConcern}
                  onChange={(e) => setSisterConcern(e.target.value)}
                >
                  <option value="">All Concerns</option>
                  {concerns.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-6 col-md-3 col-lg-2">
                <select
                  className="form-select"
                  aria-label="Filter by status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="">All Statuses</option>
                  <option value="Upcoming">Upcoming</option>
                  <option value="Ongoing">Ongoing</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>

              <div className="col-6 col-md-3 col-lg-2">
                <select
                  className="form-select"
                  aria-label="Sort projects"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                >
                  <option value="newest">Newest First</option>
                  <option value="name_asc">Name (A-Z)</option>
                  <option value="year_desc">Handover Year</option>
                </select>
              </div>
            </div>

            <div className="d-flex flex-wrap align-items-center gap-2 mt-3 pt-3 border-top">
              <span className="text-muted small fw-semibold me-1">Sister Concern:</span>
              <button
                type="button"
                className={`badge concern-chip rounded-pill px-3 py-2 border ${sisterConcern === '' ? 'active' : ''}`}
                onClick={() => setSisterConcern('')}
              >
                All Recent Group ({totalCount || projects.length})
              </button>
              {['Recent Properties Ltd', 'Recent Living Ltd', 'Recent Living Interior'].map((sc) => (
                <button
                  key={sc}
                  type="button"
                  className={`badge concern-chip rounded-pill px-3 py-2 border ${sisterConcern === sc ? 'active' : ''}`}
                  onClick={() => setSisterConcern(sc)}
                >
                  {sc}
                </button>
              ))}

              {hasActiveFilter && (
                <button type="button" onClick={resetFilters} className="btn btn-link btn-sm text-decoration-none text-muted ms-auto">
                  <i className="bi bi-x-circle me-1" />Reset Filters
                </button>
              )}
            </div>
          </div>

          {!hasLoadedOnce && loading ? (
            <div className="row g-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="col-md-6 col-lg-4">
                  <div className="glass-card skeleton-card p-3">
                    <div className="skeleton-loader mb-3" style={{ height: '190px' }} />
                    <div className="skeleton-loader mb-2" style={{ height: '20px', width: '55%' }} />
                    <div className="skeleton-loader mb-2" style={{ height: '24px', width: '85%' }} />
                    <div className="skeleton-loader" style={{ height: '16px', width: '40%' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : projects.length === 0 ? (
            <div className="col-12 text-center py-5">
              <div className="p-5 glass-card max-w-500 mx-auto">
                <i className="bi bi-search fs-1 text-muted mb-3 d-block" />
                <h4 className="fw-bold font-serif">No Matching Developments</h4>
                <p className="text-muted small">Try adjusting your search keywords or filters.</p>
                <button type="button" onClick={resetFilters} className="btn btn-primary rounded-pill px-4">
                  Reset Filters
                </button>
              </div>
            </div>
          ) : (
            <div className={`row g-4 transition-opacity ${loading ? 'opacity-75' : ''}`} id="projectsGrid">
              {projects.map((p, idx) => (
                <ProjectCard key={p.id} project={p} delay={idx * 40} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
