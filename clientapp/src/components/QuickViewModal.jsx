import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';

export default function QuickViewModal() {
  const { quickViewSlug, setQuickViewSlug, isSaved, toggleSaveProject } = useApp();
  const [building, setBuilding] = useState(null);
  const [activeImgIdx, setActiveImgIdx] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!quickViewSlug) {
      setBuilding(null);
      return;
    }
    setLoading(true);
    setActiveImgIdx(0);
    api
      .getProjectBySlug(quickViewSlug)
      .then((res) => setBuilding(res.building))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [quickViewSlug]);

  useEffect(() => {
    if (!quickViewSlug) return;
    const onEsc = (e) => e.key === 'Escape' && setQuickViewSlug(null);
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [quickViewSlug, setQuickViewSlug]);

  if (!quickViewSlug) return null;

  const images = building?.images || [];
  const mainImg = images[activeImgIdx]?.imagePath || '/images/properties/lumina-1.svg';

  return (
    <div
      className="modal fade show d-block"
      style={{ backgroundColor: 'rgba(5, 8, 17, 0.78)', backdropFilter: 'blur(10px)', zIndex: 1085 }}
      onClick={() => setQuickViewSlug(null)}
    >
      <div className="modal-dialog modal-dialog-centered modal-xl" onClick={(e) => e.stopPropagation()}>
        <div className="modal-content glass-card rounded-4 overflow-hidden border">
          <div className="modal-header border-bottom px-4 py-3">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <span className="badge-editorial">Quick Preview</span>
              {building && (
                <>
                  <span className={`badge badge-status-${building.statusText.toLowerCase()}`}>{building.statusText}</span>
                  <span className="badge bg-primary bg-opacity-90 text-white">{building.propertyType}</span>
                </>
              )}
            </div>
            <button type="button" className="btn-close" onClick={() => setQuickViewSlug(null)} aria-label="Close" />
          </div>

          <div className="modal-body p-4">
            {loading || !building ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary mb-2" />
                <div className="text-muted small">Loading property highlights...</div>
              </div>
            ) : (
              <div className="row g-4 align-items-start">
                <div className="col-lg-6">
                  <div
                    className="rounded-4 overflow-hidden position-relative mb-3"
                    style={{ height: '320px', background: 'linear-gradient(145deg, #0b1322, #162238)' }}
                  >
                    <img src={mainImg} alt={building.name} className="w-100 h-100" style={{ objectFit: 'contain' }} />
                  </div>
                  {images.length > 1 && (
                    <div className="d-flex gap-2 overflow-auto pb-1">
                      {images.map((img, i) => (
                        <button
                          key={img.id}
                          type="button"
                          onClick={() => setActiveImgIdx(i)}
                          className={`p-0 border rounded-2 overflow-hidden flex-shrink-0 ${
                            i === activeImgIdx ? 'border-primary border-2' : 'opacity-75'
                          }`}
                          style={{ width: '72px', height: '54px' }}
                        >
                          <img src={img.imagePath} alt="" className="w-100 h-100 object-fit-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="col-lg-6">
                  <small className="text-primary fw-bold text-uppercase tracking-wider">{building.sisterConcern}</small>
                  <h2 className="fw-bold font-serif mt-1 mb-2">{building.name}</h2>
                  <p className="text-muted small mb-4">
                    <i className="bi bi-geo-alt-fill text-primary me-1" />
                    {building.address}
                  </p>

                  <div className="row g-2 mb-4">
                    {[
                      ['Handover', building.handoverDate || building.completionYear || building.statusText, 'bi-calendar-check'],
                      ['Facing', building.facing, 'bi-compass'],
                      ['Storied', building.storied, 'bi-layers'],
                      ['Apartment Size', building.apartmentSize, 'bi-aspect-ratio'],
                      ['Land Size', building.landSize, 'bi-rulers'],
                    ]
                      .filter(([, val]) => Boolean(val))
                      .map(([label, val, icon]) => (
                        <div key={label} className="col-6">
                          <div className="p-2 px-3 rounded-3 bg-body border h-100">
                            <small className="text-muted d-block" style={{ fontSize: '11px' }}>
                              <i className={`bi ${icon} text-primary me-1`} />
                              {label}
                            </small>
                            <span className="fw-semibold small">{val}</span>
                          </div>
                        </div>
                      ))}
                  </div>

                  {building.apartmentContainsList?.length > 0 && (
                    <div className="mb-4">
                      <small className="text-muted fw-semibold d-block mb-2">Apartment Contains:</small>
                      <div className="d-flex flex-wrap gap-1">
                        {building.apartmentContainsList.map((item, idx) => (
                          <span key={idx} className="badge bg-success bg-opacity-10 text-success border border-success border-opacity-25 fw-normal">
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="d-flex flex-wrap gap-2 pt-2">
                    <Link
                      to={`/projects/${building.slug}`}
                      onClick={() => setQuickViewSlug(null)}
                      className="btn btn-primary rounded-pill px-4 py-2 fw-semibold flex-grow-1"
                    >
                      Open Full Showcase <i className="bi bi-arrow-right ms-1" />
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        toggleSaveProject({
                          id: building.id,
                          name: building.name,
                          slug: building.slug,
                          address: building.address,
                          statusText: building.statusText,
                          propertyType: building.propertyType,
                          sisterConcern: building.sisterConcern,
                          primaryImage: mainImg,
                          handoverDate: building.handoverDate,
                          facing: building.facing,
                          storied: building.storied,
                        })
                      }
                      className={`btn rounded-pill px-3 py-2 fw-semibold ${
                        isSaved(building.slug) ? 'btn-danger text-white' : 'btn-outline-secondary'
                      }`}
                    >
                      <i className={`bi ${isSaved(building.slug) ? 'bi-heart-fill' : 'bi-heart'} me-1`} />
                      {isSaved(building.slug) ? 'Saved' : 'Save'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
