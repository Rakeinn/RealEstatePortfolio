import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';
import ProjectCard from '../components/ProjectCard';
import InteractiveMap, { getGoogleDirectionsUrl, getGoogleMapsUrl } from '../components/InteractiveMap';

function sanitizeHtml(html) {
  if (!html) return '';
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    doc.querySelectorAll('script, style, iframe, object, embed, form, input').forEach((el) => el.remove());
    doc.querySelectorAll('*').forEach((el) => {
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        const val = attr.value.trim().toLowerCase();
        if (name.startsWith('on') || val.startsWith('javascript:') || val.startsWith('data:text/html')) {
          el.removeAttribute(attr.name);
        }
      }
    });
    return doc.body.innerHTML;
  } catch {
    return html.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '');
  }
}

export default function ProjectDetailsPage() {
  const { slug } = useParams();
  const { notify } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);

  const [form, setForm] = useState({ clientName: '', emailAddress: '', phoneNumber: '', message: '' });
  const [submitState, setSubmitState] = useState({ loading: false, type: '', text: '' });

  const mainSwiperRef = useRef(null);
  const thumbsSwiperRef = useRef(null);

  useEffect(() => {
    setLoading(true);
    setError('');
    setActiveSlideIdx(0);
    api
      .getProjectBySlug(slug)
      .then((res) => setData(res))
      .catch((err) => setError(err.message || 'Project not found'))
      .finally(() => setLoading(false));
  }, [slug]);

  useEffect(() => {
    if (!data?.building?.images?.length || !window.Swiper) return;

    const hasMultiple = data.building.images.length > 1;
    const thumbs = hasMultiple && thumbsSwiperRef.current
      ? new window.Swiper(thumbsSwiperRef.current, {
          spaceBetween: 10,
          slidesPerView: 4,
          freeMode: true,
          watchSlidesProgress: true,
          breakpoints: { 640: { slidesPerView: 5 }, 1024: { slidesPerView: 6 } },
        })
      : null;

    const main = new window.Swiper(mainSwiperRef.current, {
      spaceBetween: 10,
      navigation: hasMultiple ? { nextEl: '.swiper-button-next', prevEl: '.swiper-button-prev' } : false,
      pagination: hasMultiple ? { el: '.swiper-pagination', clickable: true } : false,
      thumbs: thumbs ? { swiper: thumbs } : undefined,
      on: {
        slideChange: (sw) => setActiveSlideIdx(sw.activeIndex || 0),
      },
    });

    return () => {
      main?.destroy(true, true);
      thumbs?.destroy(true, true);
    };
  }, [data]);

  const handleShare = async () => {
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      notify('Project link copied to clipboard!', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const b = data.building;
    setSubmitState({ loading: true, type: '', text: '' });
    try {
      const res = await api.submitContact({
        clientName: form.clientName,
        emailAddress: form.emailAddress,
        phoneNumber: form.phoneNumber,
        subject: `Inquiry Regarding ${b.name}`,
        message: form.message,
        preferredProjectSlug: b.slug,
        targetedConcern: b.sisterConcern,
      });
      setSubmitState({ loading: false, type: 'success', text: res.message });
      notify(`Inquiry sent regarding ${b.name}!`, 'success');
      setForm({ clientName: '', emailAddress: '', phoneNumber: '', message: '' });
    } catch (err) {
      setSubmitState({ loading: false, type: 'danger', text: err.message || 'Failed to submit.' });
    }
  };

  if (loading) {
    return (
      <div className="container py-5">
        <div className="glass-card p-5 text-center">
          <div className="spinner-border text-primary mb-3" />
          <p className="text-muted mb-0">Loading architectural showcase...</p>
        </div>
      </div>
    );
  }

  if (error || !data?.building) {
    return (
      <div className="container py-5 text-center">
        <div className="glass-card p-5 max-w-500 mx-auto">
          <h3 className="fw-bold font-serif mb-2">Project Not Found</h3>
          <p className="text-muted mb-4">{error}</p>
          <Link to="/projects" className="btn btn-primary rounded-pill px-4">
            Browse All Projects
          </Link>
        </div>
      </div>
    );
  }

  const b = data.building;
  const sisterConcern = b.sisterConcern || 'Recent Properties Ltd';

  return (
    <>
      <section className="py-3 border-bottom">
        <div className="container">
          <nav aria-label="breadcrumb">
            <ol className="breadcrumb mb-0 small">
              <li className="breadcrumb-item">
                <Link to="/" className="text-decoration-none text-muted">
                  Home
                </Link>
              </li>
              <li className="breadcrumb-item">
                <Link to="/projects" className="text-decoration-none text-muted">
                  Projects
                </Link>
              </li>
              <li className="breadcrumb-item">
                <Link to={`/projects?sisterConcern=${encodeURIComponent(sisterConcern)}`} className="text-decoration-none text-muted">
                  {sisterConcern}
                </Link>
              </li>
              <li className="breadcrumb-item active text-primary fw-semibold" aria-current="page">
                {b.name}
              </li>
            </ol>
          </nav>
        </div>
      </section>

      <section className="py-5">
        <div className="container">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
            <div>
              <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                <span className="badge bg-primary px-3 py-2">
                  <i className="bi bi-building me-1" />
                  {sisterConcern}
                </span>
                <span className={`badge badge-status-${b.statusText.toLowerCase()} px-3 py-2`}>{b.statusText}</span>
                <span className="badge bg-secondary bg-opacity-10 text-body border px-3 py-2">{b.propertyType}</span>
                {b.completionYear && <span className="badge bg-dark bg-opacity-75 text-white px-3 py-2">Est. {b.completionYear}</span>}
              </div>
              <h1 className="display-4 fw-bold mb-1 font-serif">{b.name}</h1>
              <p className="text-muted lead fs-6 mb-0">
                <i className="bi bi-geo-alt-fill text-primary me-2" />
                {b.address}
              </p>
            </div>

            <div className="d-flex flex-wrap gap-2">
              <button
                type="button"
                id="shareProjectBtn"
                onClick={handleShare}
                className={`btn ${copied ? 'btn-success text-white' : 'btn-outline-secondary'} rounded-pill px-3 py-2 fw-semibold d-inline-flex align-items-center gap-2`}
              >
                <i className="bi bi-share-fill" />
                <span>{copied ? 'Copied!' : 'Share'}</span>
              </button>
              <a
                href="#inquiry-section"
                className="btn btn-primary rounded-pill px-4 py-2 fw-semibold d-inline-flex align-items-center gap-2 shadow-sm"
              >
                <i className="bi bi-chat-dots-fill" />
                <span>Inquire Now</span>
              </a>
            </div>
          </div>

          {/* Swiper Gallery */}
          <div className="glass-card p-2 p-sm-3 shadow-lg mb-5">
            <div ref={mainSwiperRef} className="swiper swiper-details-main project-details-swiper">
              <div className="swiper-wrapper">
                {b.images.map((img) => (
                  <div key={img.id} className="swiper-slide position-relative gallery-slide-container">
                    <img src={img.imagePath} alt={img.caption || b.name} className="gallery-slide-img" />
                  </div>
                ))}
              </div>
              {b.images.length > 1 && (
                <>
                  <div className="swiper-button-next text-white" />
                  <div className="swiper-button-prev text-white" />
                  <div className="swiper-pagination" />
                </>
              )}
            </div>

            {b.images[activeSlideIdx]?.caption && (
              <div className="mt-2 px-3 py-2 rounded-3 bg-body border d-flex justify-content-between align-items-center gap-2 small text-muted">
                <span>
                  <i className="bi bi-camera me-2 text-primary" />
                  {b.images[activeSlideIdx].caption}
                </span>
                {b.images.length > 1 && (
                  <span className="badge bg-secondary bg-opacity-10 text-body border flex-shrink-0">
                    {activeSlideIdx + 1} / {b.images.length}
                  </span>
                )}
              </div>
            )}

            {b.images.length > 1 && (
              <div ref={thumbsSwiperRef} className="swiper swiper-details-thumbs swiper-thumbs-gallery">
                <div className="swiper-wrapper">
                  {b.images.map((img) => (
                    <div key={img.id} className="swiper-slide">
                      <img src={img.imagePath} alt="Thumbnail" className="w-100 h-100 object-fit-cover" />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="row g-5">
            <div className="col-lg-8">
              <div className="glass-card p-4 mb-4">
                <h5 className="fw-bold mb-3 border-bottom pb-2 font-serif">Architectural Specifications</h5>
                <div className="row g-3 text-center text-sm-start">
                  <div className="col-6 col-sm-3">
                    <span className="text-muted small d-block">Sister Concern</span>
                    <strong className="text-primary">{sisterConcern}</strong>
                  </div>
                  <div className="col-6 col-sm-3">
                    <span className="text-muted small d-block">Status</span>
                    <strong className="text-body">{b.handoverDate || b.statusText}</strong>
                  </div>
                  <div className="col-6 col-sm-3">
                    <span className="text-muted small d-block">Category</span>
                    <strong className="text-body">{b.propertyType}</strong>
                  </div>
                  <div className="col-6 col-sm-3">
                    <span className="text-muted small d-block">{b.totalUnits ? 'Total Units' : 'Completion'}</span>
                    <strong className="text-body">{b.totalUnits ? `${b.totalUnits} Units` : b.completionYear || 'Ongoing'}</strong>
                  </div>
                </div>
              </div>

              {(b.facing || b.storied || b.apartmentSize || b.landSize) && (
                <div className="glass-card p-4 p-lg-5 mb-4">
                  <h4 className="fw-bold mb-3 font-serif">
                    <i className="bi bi-stars text-primary me-2" />Property Highlights
                  </h4>
                  <div className="row g-3">
                    {b.facing && (
                      <div className="col-sm-6">
                        <div className="p-3 rounded-3 bg-body border h-100">
                          <small className="text-muted d-block mb-1">Facing</small>
                          <strong className="text-body">
                            <i className="bi bi-compass me-1 text-primary" />
                            {b.facing}
                          </strong>
                        </div>
                      </div>
                    )}
                    {b.storied && (
                      <div className="col-sm-6">
                        <div className="p-3 rounded-3 bg-body border h-100">
                          <small className="text-muted d-block mb-1">Storied</small>
                          <strong className="text-body">
                            <i className="bi bi-layers me-1 text-primary" />
                            {b.storied}
                          </strong>
                        </div>
                      </div>
                    )}
                    {b.apartmentSize && (
                      <div className="col-sm-6">
                        <div className="p-3 rounded-3 bg-body border h-100">
                          <small className="text-muted d-block mb-1">Apartment Size</small>
                          <strong className="text-body">
                            <i className="bi bi-aspect-ratio me-1 text-primary" />
                            {b.apartmentSize}
                          </strong>
                        </div>
                      </div>
                    )}
                    {b.landSize && (
                      <div className="col-sm-6">
                        <div className="p-3 rounded-3 bg-body border h-100">
                          <small className="text-muted d-block mb-1">Land Size</small>
                          <strong className="text-body">
                            <i className="bi bi-rulers me-1 text-primary" />
                            {b.landSize}
                          </strong>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {b.apartmentContainsList?.length > 0 && (
                <div className="glass-card p-4 p-lg-5 mb-4">
                  <h4 className="fw-bold mb-3 font-serif">
                    <i className="bi bi-door-open text-primary me-2" />Apartment Contains
                  </h4>
                  <div className="row g-3">
                    {b.apartmentContainsList.map((item, idx) => (
                      <div key={idx} className="col-md-6">
                        <div className="d-flex align-items-center gap-3 p-3 rounded-3 bg-body border">
                          <i className="bi bi-check2-circle text-success fs-5" />
                          <span className="fw-medium">{item}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {b.longDescription && (
                <div className="glass-card p-4 p-lg-5 mb-4">
                  <h4 className="fw-bold mb-4 font-serif">Overview &amp; Design Narrative</h4>
                  <div className="text-muted lh-lg" dangerouslySetInnerHTML={{ __html: sanitizeHtml(b.longDescription) }} />
                </div>
              )}

              {b.featureList?.length > 0 && (
                <div className="glass-card p-4 p-lg-5 mb-4">
                  <h4 className="fw-bold mb-3 font-serif">
                    <i className="bi bi-layers-half text-primary me-2" />Common Features &amp; Amenities
                  </h4>
                  <p className="text-muted small mb-4">Shared building facilities and engineering amenities for residents.</p>
                  <div className="row g-3">
                    {b.featureList.map((feat, idx) => (
                      <div key={idx} className="col-md-6">
                        <div className="d-flex align-items-center gap-3 p-3 rounded-3 bg-body border">
                          <i className="bi bi-shield-check text-primary fs-4" />
                          <span className="fw-medium">{feat}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(b.neighborhoodSchoolsList?.length > 0 ||
                b.neighborhoodHospitalsList?.length > 0 ||
                b.neighborhoodTransitList?.length > 0) && (
                <div className="glass-card p-4 p-lg-5 mb-4">
                  <h4 className="fw-bold mb-4 font-serif">
                    <i className="bi bi-signpost-split text-primary me-2" />Neighborhood
                  </h4>
                  <div className="row g-4">
                    {b.neighborhoodSchoolsList?.length > 0 && (
                      <div className="col-12">
                        <h6 className="fw-bold text-primary mb-2">
                          <i className="bi bi-mortarboard-fill me-2" />School, Colleges &amp; University
                        </h6>
                        <ul className="list-group list-group-flush rounded-3 border overflow-hidden">
                          {b.neighborhoodSchoolsList.map((s, idx) => (
                            <li key={idx} className="list-group-item bg-body text-body small py-2 px-3">
                              {s}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {b.neighborhoodHospitalsList?.length > 0 && (
                      <div className="col-12">
                        <h6 className="fw-bold text-danger mb-2">
                          <i className="bi bi-hospital-fill me-2" />Hospitals
                        </h6>
                        <ul className="list-group list-group-flush rounded-3 border overflow-hidden">
                          {b.neighborhoodHospitalsList.map((h, idx) => (
                            <li key={idx} className="list-group-item bg-body text-body small py-2 px-3">
                              {h}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {b.neighborhoodTransitList?.length > 0 && (
                      <div className="col-12">
                        <h6 className="fw-bold text-success mb-2">
                          <i className="bi bi-train-front-fill me-2" />Bus / Train Station &amp; Airport
                        </h6>
                        <ul className="list-group list-group-flush rounded-3 border overflow-hidden">
                          {b.neighborhoodTransitList.map((t, idx) => (
                            <li key={idx} className="list-group-item bg-body text-body small py-2 px-3">
                              {t}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="glass-card p-4 p-lg-5 mb-4">
                <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
                  <div>
                    <h4 className="fw-bold mb-1 font-serif">
                      <i className="bi bi-geo-alt-fill text-primary me-2" />Prime Location
                    </h4>
                    <p className="text-muted small mb-0">{b.address || 'Dhaka, Bangladesh'}</p>
                  </div>
                  <div className="d-flex flex-wrap gap-2">
                    <a
                      href={getGoogleMapsUrl(b.latitude, b.longitude, b.address || `${b.name} Dhaka Bangladesh`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline-primary rounded-pill px-3 py-2 small fw-semibold d-inline-flex align-items-center gap-2"
                    >
                      <i className="bi bi-map-fill" />
                      <span>Open in Google Maps</span>
                    </a>
                    <a
                      href={getGoogleDirectionsUrl(b.latitude, b.longitude, b.address || `${b.name} Dhaka Bangladesh`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-primary rounded-pill px-3 py-2 small fw-semibold d-inline-flex align-items-center gap-2"
                    >
                      <i className="bi bi-sign-turn-right-fill" />
                      <span>Directions</span>
                    </a>
                  </div>
                </div>

                <div className="mb-4">
                  <InteractiveMap
                    height="360px"
                    zoom={16}
                    openFirstPopup
                    locations={[
                      {
                        name: b.name,
                        label: b.name,
                        slug: null,
                        address: b.address || 'Dhaka, Bangladesh',
                        lat: b.latitude,
                        lng: b.longitude,
                        statusText: b.statusText,
                        image: b.images?.[0]?.imagePath,
                      },
                    ]}
                  />
                </div>

                <div className="p-3 rounded-3 bg-body border">
                  <div className="row g-3">
                    <div className="col-md-4">
                      <small className="text-muted d-block mb-1">Coordinates</small>
                      <strong className="text-body small">
                        <i className="bi bi-compass me-1 text-primary" />
                        {Number.isFinite(Number(b.latitude)) && Math.abs(b.latitude) > 0.1
                          ? `${Number(b.latitude).toFixed(5)}, ${Number(b.longitude).toFixed(5)}`
                          : 'Dhaka Metro'}
                      </strong>
                    </div>
                    <div className="col-md-4">
                      <small className="text-muted d-block mb-1">Development Wing</small>
                      <strong className="text-primary small">
                        <i className="bi bi-building me-1" />
                        {sisterConcern}
                      </strong>
                    </div>
                    <div className="col-md-4">
                      <small className="text-muted d-block mb-1">Status</small>
                      <strong className="text-success small">
                        <i className="bi bi-check2-circle me-1" />
                        {b.handoverDate || b.statusText}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-lg-4">
              <div className="sticky-top" style={{ top: '100px', zIndex: 10 }} id="inquiry-section">
                <div className="glass-card p-4">
                  <h5 className="fw-bold mb-1 font-serif">Inquire About This Property</h5>
                  <p className="text-muted small mb-3">
                    Direct inquiry to <strong>{sisterConcern}</strong>.
                  </p>

                  <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                      <label className="form-label small fw-semibold">Your Name *</label>
                      <input
                        type="text"
                        className="form-control rounded-3 py-2"
                        placeholder="Full name"
                        value={form.clientName}
                        onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                        required
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label small fw-semibold">Email Address *</label>
                      <input
                        type="email"
                        className="form-control rounded-3 py-2"
                        placeholder="email@address.com"
                        value={form.emailAddress}
                        onChange={(e) => setForm({ ...form, emailAddress: e.target.value })}
                        required
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label small fw-semibold">Phone Number</label>
                      <input
                        type="tel"
                        className="form-control rounded-3 py-2"
                        placeholder="+880 1711 000000"
                        value={form.phoneNumber}
                        onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label small fw-semibold">Message</label>
                      <textarea
                        className="form-control rounded-3"
                        rows="3"
                        placeholder="Specify questions or viewing dates..."
                        value={form.message}
                        onChange={(e) => setForm({ ...form, message: e.target.value })}
                        required
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitState.loading}
                      className="btn btn-outline-primary w-100 rounded-pill py-3 fw-bold"
                    >
                      <i className="bi bi-send-fill me-2" />
                      {submitState.loading ? 'Submitting...' : `Send Inquiry to ${sisterConcern}`}
                    </button>
                    {submitState.text && <div className={`alert alert-${submitState.type} mt-3`}>{submitState.text}</div>}
                  </form>
                </div>
              </div>
            </div>
          </div>

          {data.similarProjects?.length > 0 && (
            <div className="mt-5 pt-5 border-top" data-aos="fade-up">
              <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-end gap-3 mb-4">
                <div>
                  <span className="badge-editorial d-inline-block mb-2">Similar Portfolio</span>
                  <h3 className="fw-bold mb-0 font-serif">Complementary Recent Group Works</h3>
                </div>
                <Link to="/projects" className="btn btn-outline-primary rounded-pill px-4 align-self-start align-self-sm-auto">
                  Browse All Projects &rarr;
                </Link>
              </div>
              <div className="row g-4">
                {data.similarProjects.map((sim) => (
                  <ProjectCard key={sim.id} project={sim} />
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
