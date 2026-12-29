import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';
import ProjectCard from '../components/ProjectCard';
import AnimatedCounter from '../components/AnimatedCounter';

const GALLERY_ITEMS = [
  {
    img: '/images/hero/slide-1.jpg',
    title: 'Grand Residential Arrival Court',
    category: 'Signature Architecture',
    badgeClass: 'bg-primary bg-opacity-90 text-white',
    desc: 'Signature landscaped entrance with warm ambient evening illumination.',
  },
  {
    img: '/images/hero/slide-2.jpg',
    title: 'Cascading Balconies & Sky Gardens',
    category: 'Eco-Architecture',
    badgeClass: 'bg-success bg-opacity-90 text-white',
    desc: 'Biophilic facade integration with natural sunlight.',
  },
  {
    img: '/images/hero/slide-3.jpg',
    title: 'Sunlit Panoramic Duplex Living',
    category: 'Living Interior',
    badgeClass: 'bg-warning text-dark fw-semibold',
    desc: 'High-ceiling panoramic residences by Recent Living Interior.',
  },
  {
    img: '/images/properties/recent-renu-garden.jpg',
    title: 'Recent Renu Garden',
    category: 'Commercial + Residential',
    badgeClass: 'bg-primary bg-opacity-90 text-white',
    desc: '8-Katha East-Facing B+G+08 Floors in Uttara, Dhaka.',
    imgStyle: { objectPosition: 'center 20%' },
  },
  {
    img: '/images/properties/recent-jahanara-garden.jpg',
    title: 'Recent Jahanara Garden',
    category: 'Recent Living Ltd',
    badgeClass: 'bg-success bg-opacity-90 text-white',
    desc: '6.5-Katha South-Facing G+09 Floors on KC School Road, Uttara.',
  },
  {
    img: '/images/properties/takowa-recent-park.jpg',
    title: 'Takowa Recent Park',
    category: 'Recent Properties Ltd',
    badgeClass: 'bg-primary bg-opacity-90 text-white',
    desc: '10-Katha East-Facing G+09 Floors in Prembagan, Dakshinkhan.',
  },
];

export default function HomePage() {
  const { notify, siteContent } = useApp();
  const [homeData, setHomeData] = useState({
    recentProjects: [],
    totalProjectsCount: 0,
    completedProjectsCount: 0,
    ongoingProjectsCount: 0,
    upcomingProjectsCount: 0,
    content: {},
  });
  const [catFilter, setCatFilter] = useState('all');
  const [isShowingVideo, setIsShowingVideo] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(null);

  const [jvForm, setJvForm] = useState({
    targetedConcern: 'Recent Living Ltd',
    clientName: '',
    emailAddress: '',
    phoneNumber: '',
    subject: '',
    message: '',
    preferredProjectSlug: 'joint-venture-inquiry',
  });
  const [jvStatus, setJvStatus] = useState({ type: '', text: '', loading: false });

  const videoRef = useRef(null);
  const swiperElRef = useRef(null);
  const swiperInstanceRef = useRef(null);

  useEffect(() => {
    api.getHome().then((data) => setHomeData(data)).catch(console.error);
  }, []);

  // Initialize Hero Swiper + Auto-Music Video
  useEffect(() => {
    if (window.Swiper && swiperElRef.current) {
      const sw = new window.Swiper(swiperElRef.current, {
        loop: true,
        speed: 800,
        effect: 'fade',
        fadeEffect: { crossFade: true },
        autoplay: { delay: 4500, disableOnInteraction: false },
        pagination: { el: '#heroPagination', clickable: true },
        simulateTouch: true,
        grabCursor: true,
      });
      sw.autoplay.stop();
      swiperInstanceRef.current = sw;
    }

    const vid = videoRef.current;
    if (vid) {
      vid.muted = false;
      vid.volume = 1.0;
      const playPromise = vid.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          vid.muted = true;
          setIsMuted(true);
          vid.play().catch(() => {});

          const autoUnmute = () => {
            if (videoRef.current) {
              videoRef.current.muted = false;
              videoRef.current.volume = 1.0;
              setIsMuted(false);
            }
            ['pointerdown', 'touchstart', 'click', 'scroll', 'keydown'].forEach((evt) =>
              window.removeEventListener(evt, autoUnmute)
            );
          };

          ['pointerdown', 'touchstart', 'click', 'scroll', 'keydown'].forEach((evt) =>
            window.addEventListener(evt, autoUnmute, { once: true, passive: true })
          );
        });
      }
    }

    return () => {
      if (swiperInstanceRef.current) {
        swiperInstanceRef.current.destroy(true, true);
      }
    };
  }, []);

  // Lightbox keyboard nav
  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxIdx(null);
      if (e.key === 'ArrowLeft') setLightboxIdx((i) => (i - 1 + GALLERY_ITEMS.length) % GALLERY_ITEMS.length);
      if (e.key === 'ArrowRight') setLightboxIdx((i) => (i + 1) % GALLERY_ITEMS.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx]);

  const showCarousel = (direction) => {
    if (videoRef.current && !videoRef.current.paused) videoRef.current.pause();
    setIsShowingVideo(false);
    if (swiperInstanceRef.current) {
      swiperInstanceRef.current.autoplay.start();
      if (direction === 'next') swiperInstanceRef.current.slideNext();
      if (direction === 'prev') swiperInstanceRef.current.slidePrev();
    }
  };

  const toggleSound = (e) => {
    e.stopPropagation();
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setIsMuted(vid.muted);
    if (!vid.muted && vid.paused && isShowingVideo) {
      vid.play().catch(() => {});
    }
  };

  const handleJvSubmit = async (e) => {
    e.preventDefault();
    setJvStatus({ type: '', text: '', loading: true });
    try {
      const res = await api.submitContact(jvForm);
      setJvStatus({ type: 'success', text: res.message, loading: false });
      notify('Joint Venture inquiry sent! Our team will reach out soon.', 'success');
      setJvForm({
        targetedConcern: 'Recent Living Ltd',
        clientName: '',
        emailAddress: '',
        phoneNumber: '',
        subject: '',
        message: '',
        preferredProjectSlug: 'joint-venture-inquiry',
      });
    } catch (err) {
      setJvStatus({ type: 'danger', text: err.message || 'Failed to submit inquiry.', loading: false });
    }
  };

  const cms = siteContent?.home && Object.keys(siteContent.home).length > 0 ? siteContent.home : homeData.content || {};
  const heroTitle =
    cms.Hero_Title || 'Thoughtfully Designed Homes & Iconic Spaces in Bangladesh';
  const heroSubtitle =
    cms.Hero_Subtitle ||
    'Recent Group unites Recent Properties Ltd, Recent Living Ltd, and Recent Living Interior to create trusted residential apartments, commercial projects, and transparent joint ventures across Bangladesh.';
  const heroCtaPrimary = cms.Hero_CTA_Text || 'Our Projects';
  const heroCtaSecondary = cms.Hero_Secondary_CTA || 'Contact Us';
  const recentEyebrow = cms.RecentProjects_Eyebrow || 'Portfolio Showcase';
  const recentTitle = cms.RecentProjects_Title || 'Recent Projects';
  const recentSubtitle = cms.RecentProjects_Subtitle || 'Explore our latest residential, commercial, and mix developments across Bangladesh.';
  const galleryEyebrow = cms.Gallery_Eyebrow || 'Visual Showcase';
  const galleryTitle = cms.Gallery_Title || 'Living Spaces & Architecture';
  const gallerySubtitle = cms.Gallery_Subtitle || 'Experience the quality, contemporary aesthetics, and serene environments crafted across our developments in Bangladesh.';
  const jvBadge = cms.JV_Badge || 'Joint Venture Opportunity';
  const jvTitle = cms.JV_Title || 'Landowner Partnerships';
  const jvDescription = cms.JV_Description || 'At Recent Living Ltd., we bring together landowners, investors, professionals, architects, and engineers to transform prime plots into successful real estate landmarks.';

  const filteredProjects = homeData.recentProjects.filter(
    (p) => catFilter === 'all' || (p.propertyType || 'Residential').toLowerCase() === catFilter.toLowerCase()
  );

  return (
    <>
      {/* 1. Hero Media Banner */}
      <section className="hero-media-banner position-relative overflow-hidden" id="heroMediaBanner">
        <div
          className={`hero-video-wrapper ${!isShowingVideo ? 'hidden' : ''}`}
          id="heroVideoWrapper"
          onClick={() => showCarousel()}
          title="Click anywhere to pause video and view photo carousel"
        >
          <video
            ref={videoRef}
            id="heroVideo"
            autoPlay
            playsInline
            poster="/images/hero/slide-1.jpg"
            preload="auto"
            onEnded={() => showCarousel()}
          >
            <source src="/videos/hero-banner.mp4" type="video/mp4" />
          </video>
        </div>

        <div className="hero-carousel-wrapper" id="heroCarouselWrapper">
          <div ref={swiperElRef} className="swiper hero-media-swiper" id="heroSwiper">
            <div className="swiper-wrapper">
              <div className="swiper-slide">
                <img src="/images/hero/slide-1.jpg" alt="Recent Living Luxury Residential Entrance & Lobby" />
              </div>
              <div className="swiper-slide">
                <img src="/images/hero/slide-2.jpg" alt="Recent Living Eco-Condominium Architecture" />
              </div>
              <div className="swiper-slide">
                <img src="/images/hero/slide-3.jpg" alt="Recent Living Penthouse Interior & Better Lifestyle" />
              </div>
            </div>
            <div className="hero-swiper-pagination" id="heroPagination" />
          </div>
        </div>

        <div className="hero-overlay" />

        <button
          type="button"
          className="hero-carousel-nav hero-carousel-prev"
          onClick={(e) => {
            e.stopPropagation();
            if (isShowingVideo) showCarousel('prev');
            else swiperInstanceRef.current?.slidePrev();
          }}
          aria-label="Previous Image"
        >
          <i className="bi bi-chevron-left" />
        </button>
        <button
          type="button"
          className="hero-carousel-nav hero-carousel-next"
          onClick={(e) => {
            e.stopPropagation();
            if (isShowingVideo) showCarousel('next');
            else swiperInstanceRef.current?.slideNext();
          }}
          aria-label="Next Image"
        >
          <i className="bi bi-chevron-right" />
        </button>

        <div className="container hero-content-container py-5">
          <div className="row">
            <div className="col-lg-9 col-xl-8">
              <h1 className="display-3 fw-bold text-white lh-sm mb-3 font-serif text-shadow-lg">{heroTitle}</h1>
              <p
                className="lead text-white text-opacity-90 mb-4 pe-lg-5 fs-5 text-shadow-sm"
                style={{ fontWeight: 400, lineHeight: 1.7 }}
              >
                {heroSubtitle}
              </p>
              <div className="d-flex flex-wrap gap-3 align-items-center pt-2">
                <Link
                  to="/projects"
                  className="btn btn-primary btn-lg btn-glow-pulse rounded-pill px-4 py-3 shadow-lg d-inline-flex align-items-center gap-2 fw-semibold"
                >
                  <span>{heroCtaPrimary}</span>
                  <i className="bi bi-arrow-right" />
                </Link>
                <Link
                  to="/contact"
                  className="btn btn-outline-light btn-lg rounded-pill px-4 py-3 backdrop-blur shadow-sm d-inline-flex align-items-center gap-2 fw-semibold"
                >
                  <i className="bi bi-envelope-fill" />
                  <span>{heroCtaSecondary}</span>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Sound-Only Floating Button */}
        <div className="hero-media-toolbar">
          <button
            type="button"
            className="hero-sound-btn"
            id="heroAudioToggleBtn"
            onClick={toggleSound}
            title={isMuted ? 'Turn Sound On' : 'Turn Sound Off'}
            aria-label={isMuted ? 'Turn Sound On' : 'Turn Sound Off'}
            aria-pressed={!isMuted}
          >
            <i className={`bi ${isMuted ? 'bi-volume-mute-fill' : 'bi-volume-up-fill'}`} id="heroAudioIcon" />
          </button>
        </div>

        <a href="#sister-concerns" className="hero-scroll-cue d-none d-md-inline-flex" aria-label="Scroll to explore">
          <span className="hero-scroll-dot" />
          <i className="bi bi-chevron-down" />
        </a>
      </section>

      {/* 2. Sister Concerns */}
      <section id="sister-concerns" className="py-5 pb-4">
        <div className="container">
          <div className="d-flex justify-content-between align-items-center mb-3" data-aos="fade-up">
            <span className="badge-editorial">Our Sister Concerns</span>
            <small className="text-muted fw-medium d-none d-sm-inline" style={{ fontSize: '12px' }}>
              Recent Group Subsidiaries
            </small>
          </div>

          <div className="row g-4">
            <div className="col-md-4" data-aos="fade-up" data-aos-delay="50">
              <div
                className="glass-card glass-card-hover sister-card sister-card-blue p-4 h-100 d-flex align-items-center gap-3"
              >
                <span className="sister-icon-orb sister-orb-blue flex-shrink-0">
                  <i className="bi bi-building" />
                </span>
                <div>
                  <h6 className="fw-bold mb-1" style={{ fontSize: '15px' }}>
                    Recent Properties Ltd
                  </h6>
                  <small className="text-muted d-block" style={{ fontSize: '12.5px' }}>
                    Civil &amp; Commercial High-Rises
                  </small>
                </div>
              </div>
            </div>

            <div className="col-md-4" data-aos="fade-up" data-aos-delay="150">
              <div
                className="glass-card glass-card-hover sister-card sister-card-green p-4 h-100 d-flex align-items-center gap-3"
              >
                <span className="sister-icon-orb sister-orb-green flex-shrink-0">
                  <i className="bi bi-houses" />
                </span>
                <div>
                  <h6 className="fw-bold mb-1" style={{ fontSize: '15px' }}>
                    Recent Living Ltd.
                  </h6>
                  <small className="text-muted d-block" style={{ fontSize: '12.5px' }}>
                    Residential Homes &amp; Better Lifestyle
                  </small>
                </div>
              </div>
            </div>

            <div className="col-md-4" data-aos="fade-up" data-aos-delay="250">
              <div
                className="glass-card glass-card-hover sister-card sister-card-gold p-4 h-100 d-flex align-items-center gap-3"
              >
                <span className="sister-icon-orb sister-orb-gold flex-shrink-0">
                  <i className="bi bi-palette" />
                </span>
                <div>
                  <h6 className="fw-bold mb-1" style={{ fontSize: '15px' }}>
                    Recent Living Interior
                  </h6>
                  <small className="text-muted d-block" style={{ fontSize: '12.5px' }}>
                    Turnkey Interiors &amp; Fit-Outs
                  </small>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Recent Projects */}
      <section className="py-5" id="recent-projects">
        <div className="container py-lg-4">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-4" data-aos="fade-up">
            <div>
              <span className="badge-editorial d-inline-block mb-2">{recentEyebrow}</span>
              <h2 className="display-5 fw-bold mb-2 font-serif">{recentTitle}</h2>
              <p className="text-muted mb-0">
                {recentSubtitle}
              </p>
            </div>
            <div className="mt-3 mt-md-0">
              <Link to="/projects" className="btn btn-outline-primary rounded-pill px-4">
                View Complete Portfolio ({homeData.totalProjectsCount}) <i className="bi bi-arrow-right ms-1" />
              </Link>
            </div>
          </div>

          {/* Interactive Category Filter Pills */}
          <div className="d-flex flex-wrap align-items-center gap-2 mb-4" data-aos="fade-up" data-aos-delay="50">
            {[
              { id: 'all', label: 'All Developments' },
              { id: 'Residential', label: 'Residential' },
              { id: 'Commercial', label: 'Commercial' },
              { id: 'Mix', label: 'Mix (Commercial + Residential)' },
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                className={`btn btn-sm rounded-pill px-3 py-2 fw-semibold home-cat-pill ${catFilter === pill.id ? 'active' : ''}`}
                onClick={() => setCatFilter(pill.id)}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="row g-4" id="homeRecentProjectsGrid">
            {filteredProjects.length > 0 ? (
              filteredProjects.map((p, idx) => <ProjectCard key={p.id} project={p} delay={idx * 60} />)
            ) : (
              <div className="col-12">
                <div className="glass-card p-4 text-center">
                  <p className="text-muted mb-3">No developments currently listed under {catFilter}.</p>
                  <button type="button" onClick={() => setCatFilter('all')} className="btn btn-primary btn-sm rounded-pill px-4">
                    Show All Developments
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Portfolio Metrics Strip */}
          <div className="row g-3 mt-4 pt-2" data-aos="fade-up" data-aos-delay="100">
            <div className={homeData.upcomingProjectsCount > 0 ? 'col-6 col-md-3' : 'col-4'}>
              <div className="glass-card p-3 text-center">
                <div className="display-6 fw-bold font-serif text-primary">
                  <AnimatedCounter target={homeData.totalProjectsCount} />
                </div>
                <small className="text-muted text-uppercase tracking-wider fw-semibold" style={{ fontSize: '11px' }}>
                  Total Projects
                </small>
              </div>
            </div>
            <div className={homeData.upcomingProjectsCount > 0 ? 'col-6 col-md-3' : 'col-4'}>
              <div className="glass-card p-3 text-center">
                <div className="display-6 fw-bold font-serif text-success">
                  <AnimatedCounter target={homeData.completedProjectsCount} />
                </div>
                <small className="text-muted text-uppercase tracking-wider fw-semibold" style={{ fontSize: '11px' }}>
                  Completed
                </small>
              </div>
            </div>
            <div className={homeData.upcomingProjectsCount > 0 ? 'col-6 col-md-3' : 'col-4'}>
              <div className="glass-card p-3 text-center">
                <div className="display-6 fw-bold font-serif text-info">
                  <AnimatedCounter target={homeData.ongoingProjectsCount} />
                </div>
                <small className="text-muted text-uppercase tracking-wider fw-semibold" style={{ fontSize: '11px' }}>
                  Ongoing
                </small>
              </div>
            </div>
            {homeData.upcomingProjectsCount > 0 && (
              <div className="col-6 col-md-3">
                <div className="glass-card p-3 text-center">
                  <div className="display-6 fw-bold font-serif text-warning">
                    <AnimatedCounter target={homeData.upcomingProjectsCount} />
                  </div>
                  <small className="text-muted text-uppercase tracking-wider fw-semibold" style={{ fontSize: '11px' }}>
                    Upcoming
                  </small>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4. Living Spaces & Architecture Bento Grid */}
      <section id="gallery-grid" className="py-5">
        <div className="container py-lg-4">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end mb-5" data-aos="fade-up">
            <div>
              <span className="badge-editorial d-inline-block mb-2">{galleryEyebrow}</span>
              <h2 className="display-5 fw-bold font-serif mb-2">{galleryTitle}</h2>
              <p className="text-muted mb-0">
                {gallerySubtitle}
              </p>
            </div>
            <div className="mt-3 mt-md-0">
              <span className="text-muted small d-inline-flex align-items-center gap-2">
                <i className="bi bi-stars text-warning" />
                <span>Click any image to view in full resolution</span>
              </span>
            </div>
          </div>

          <div className="row g-4 gallery-animated-grid">
            <div className="col-lg-8" data-aos="fade-up" data-aos-duration="750">
              <div
                className="gallery-tile gallery-tile-lg position-relative overflow-hidden rounded-4 shadow-sm"
                onClick={() => setLightboxIdx(0)}
              >
                <img src={GALLERY_ITEMS[0].img} alt={GALLERY_ITEMS[0].title} className="gallery-tile-img w-100 h-100" loading="lazy" />
                <div className="gallery-tile-overlay" />
                <div className="gallery-tile-content">
                  <span className={`badge ${GALLERY_ITEMS[0].badgeClass} rounded-pill px-3 py-1 small mb-2`}>
                    {GALLERY_ITEMS[0].category}
                  </span>
                  <h4 className="text-white fw-bold font-serif mb-1 text-shadow-sm">{GALLERY_ITEMS[0].title}</h4>
                  <p className="text-white text-opacity-80 small mb-0 d-none d-sm-block">{GALLERY_ITEMS[0].desc}</p>
                </div>
                <div className="gallery-tile-zoom-icon">
                  <i className="bi bi-arrows-fullscreen" />
                </div>
              </div>
            </div>

            <div className="col-lg-4">
              <div className="row g-4">
                {[1, 2].map((i) => (
                  <div key={i} className="col-md-6 col-lg-12" data-aos="fade-up" data-aos-duration="750" data-aos-delay={i * 100}>
                    <div
                      className="gallery-tile gallery-tile-sm position-relative overflow-hidden rounded-4 shadow-sm"
                      onClick={() => setLightboxIdx(i)}
                    >
                      <img src={GALLERY_ITEMS[i].img} alt={GALLERY_ITEMS[i].title} className="gallery-tile-img w-100 h-100" loading="lazy" />
                      <div className="gallery-tile-overlay" />
                      <div className="gallery-tile-content">
                        <span className={`badge ${GALLERY_ITEMS[i].badgeClass} rounded-pill px-3 py-1 small mb-2`}>
                          {GALLERY_ITEMS[i].category}
                        </span>
                        <h5 className="text-white fw-bold font-serif mb-1 text-shadow-sm">{GALLERY_ITEMS[i].title}</h5>
                        <p className="text-white text-opacity-80 small mb-0">{GALLERY_ITEMS[i].desc}</p>
                      </div>
                      <div className="gallery-tile-zoom-icon">
                        <i className="bi bi-arrows-fullscreen" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {[3, 4, 5].map((i) => (
              <div key={i} className="col-md-4" data-aos="fade-up" data-aos-duration="750" data-aos-delay={(i - 2) * 100}>
                <div
                  className="gallery-tile gallery-tile-sm position-relative overflow-hidden rounded-4 shadow-sm"
                  onClick={() => setLightboxIdx(i)}
                >
                  <img
                    src={GALLERY_ITEMS[i].img}
                    alt={GALLERY_ITEMS[i].title}
                    className="gallery-tile-img w-100 h-100"
                    style={GALLERY_ITEMS[i].imgStyle}
                    loading="lazy"
                  />
                  <div className="gallery-tile-overlay" />
                  <div className="gallery-tile-content">
                    <span className={`badge ${GALLERY_ITEMS[i].badgeClass} rounded-pill px-3 py-1 small mb-2`}>
                      {GALLERY_ITEMS[i].category}
                    </span>
                    <h5 className="text-white fw-bold font-serif mb-1 text-shadow-sm">{GALLERY_ITEMS[i].title}</h5>
                    <p className="text-white text-opacity-80 small mb-0">{GALLERY_ITEMS[i].desc}</p>
                  </div>
                  <div className="gallery-tile-zoom-icon">
                    <i className="bi bi-arrows-fullscreen" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery Lightbox Modal */}
      {lightboxIdx !== null && (
        <div
          className="modal fade show d-block"
          style={{ backgroundColor: 'rgba(5, 8, 17, 0.85)', backdropFilter: 'blur(8px)' }}
          tabIndex="-1"
          onClick={() => setLightboxIdx(null)}
        >
          <div className="modal-dialog modal-dialog-centered modal-xl" onClick={(e) => e.stopPropagation()}>
            <div className="modal-content bg-dark border-secondary border-opacity-25 rounded-4 overflow-hidden">
              <div className="modal-header border-bottom border-secondary border-opacity-25 px-3 py-2 d-flex justify-content-between align-items-center bg-black bg-opacity-75">
                <div className="d-flex align-items-center gap-2 overflow-hidden">
                  <span className="badge bg-primary rounded-pill px-2 py-1 small flex-shrink-0">
                    {GALLERY_ITEMS[lightboxIdx].category}
                  </span>
                  <h6 className="text-white fw-bold font-serif mb-0 text-truncate">
                    {GALLERY_ITEMS[lightboxIdx].title}
                  </h6>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white flex-shrink-0"
                  onClick={() => setLightboxIdx(null)}
                  aria-label="Close"
                />
              </div>
              <div className="modal-body p-0 text-center position-relative" style={{ backgroundColor: '#050811' }}>
                <button
                  type="button"
                  className="lightbox-nav-btn"
                  style={{ left: '12px' }}
                  onClick={() => setLightboxIdx((lightboxIdx - 1 + GALLERY_ITEMS.length) % GALLERY_ITEMS.length)}
                  aria-label="Previous"
                >
                  <i className="bi bi-chevron-left" />
                </button>
                <img
                  src={GALLERY_ITEMS[lightboxIdx].img}
                  alt={GALLERY_ITEMS[lightboxIdx].title}
                  className="img-fluid"
                  style={{ maxHeight: '72vh', width: '100%', objectFit: 'contain' }}
                />
                <button
                  type="button"
                  className="lightbox-nav-btn"
                  style={{ right: '12px' }}
                  onClick={() => setLightboxIdx((lightboxIdx + 1) % GALLERY_ITEMS.length)}
                  aria-label="Next"
                >
                  <i className="bi bi-chevron-right" />
                </button>
                <div className="p-3 text-start bg-black bg-opacity-75 backdrop-blur border-top border-secondary border-opacity-25 d-flex justify-content-between align-items-center gap-2">
                  <small className="text-white text-opacity-75 mb-0">{GALLERY_ITEMS[lightboxIdx].desc}</small>
                  <button type="button" className="btn btn-outline-light btn-sm rounded-pill px-3 flex-shrink-0" onClick={() => setLightboxIdx(null)}>
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. Joint Venture Section */}
      <section id="joint-venture" className="py-5">
        <div className="container py-lg-4">
          <div className="glass-card p-4 p-lg-5 shadow-lg">
            <div className="row g-5 align-items-center">
              <div className="col-lg-5">
                <span className="badge-editorial d-inline-block mb-3">{jvBadge}</span>
                <h2 className="display-6 fw-bold mb-3 font-serif">{jvTitle}</h2>
                <p className="text-muted mb-4 lh-lg">
                  {jvDescription}
                </p>
                <div className="d-flex flex-column gap-3 text-muted small">
                  <div className="d-flex align-items-center gap-3">
                    <span className="p-2 rounded-circle bg-success bg-opacity-10 text-success">
                      <i className="bi bi-shield-check" />
                    </span>
                    <span>Transparent and ethical Joint Venture agreements.</span>
                  </div>
                  <div className="d-flex align-items-center gap-3">
                    <span className="p-2 rounded-circle bg-success bg-opacity-10 text-success">
                      <i className="bi bi-clock-history" />
                    </span>
                    <span>On-time project delivery with highest construction standards.</span>
                  </div>
                </div>
              </div>

              <div className="col-lg-7">
                <form onSubmit={handleJvSubmit}>
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Target Concern / Subsidiary</label>
                      <select
                        className="form-select rounded-3 py-2"
                        value={jvForm.targetedConcern}
                        onChange={(e) => setJvForm({ ...jvForm, targetedConcern: e.target.value })}
                      >
                        <option value="Recent Living Ltd">Recent Living Ltd. (Residential &amp; JV)</option>
                        <option value="Recent Properties Ltd">Recent Properties Ltd (Commercial &amp; Land)</option>
                        <option value="Recent Living Interior">Recent Living Interior (Interior Design)</option>
                        <option value="Recent Group Corporate">Recent Group Corporate</option>
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Full Name *</label>
                      <input
                        type="text"
                        className="form-control rounded-3 py-2"
                        placeholder="e.g. Engr. Rafiqul Islam"
                        value={jvForm.clientName}
                        onChange={(e) => setJvForm({ ...jvForm, clientName: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Email Address *</label>
                      <input
                        type="email"
                        className="form-control rounded-3 py-2"
                        placeholder="rafiqul@domain.com"
                        value={jvForm.emailAddress}
                        onChange={(e) => setJvForm({ ...jvForm, emailAddress: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Phone Number *</label>
                      <input
                        type="tel"
                        className="form-control rounded-3 py-2"
                        placeholder="+880 1711 000000"
                        value={jvForm.phoneNumber}
                        onChange={(e) => setJvForm({ ...jvForm, phoneNumber: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-semibold">Subject *</label>
                      <input
                        type="text"
                        className="form-control rounded-3 py-2"
                        placeholder="Joint Venture / Apartment Inquiry"
                        value={jvForm.subject}
                        onChange={(e) => setJvForm({ ...jvForm, subject: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-semibold">Message / Land Details *</label>
                      <textarea
                        className="form-control rounded-3"
                        rows="4"
                        placeholder="Specify land location, size in katha, road width, or apartment inquiry details..."
                        value={jvForm.message}
                        onChange={(e) => setJvForm({ ...jvForm, message: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-12">
                      <button
                        type="submit"
                        disabled={jvStatus.loading}
                        className="btn btn-success rounded-pill px-5 py-3 w-100 fw-bold"
                      >
                        <i className="bi bi-send-fill me-2" />
                        {jvStatus.loading ? 'Submitting...' : 'Submit Inquiry to Recent Living Ltd.'}
                      </button>
                      {jvStatus.text && <div className={`alert alert-${jvStatus.type} mt-3`}>{jvStatus.text}</div>}
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
