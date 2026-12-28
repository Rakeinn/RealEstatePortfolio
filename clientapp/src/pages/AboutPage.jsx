import React from 'react';
import { useApp } from '../context/AppContext';

export default function AboutPage() {
  const { siteContent } = useApp();
  const cms = siteContent?.about || {};
  return (
    <>
      <section className="py-5 border-bottom">
        <div className="container py-lg-4 text-center">
          <span className="badge-editorial d-inline-block mb-3" data-aos="fade-down">
            {cms.Hero_Badge || 'Corporate Profile'}
          </span>
          <h1 className="display-4 fw-bold mb-3 font-serif" data-aos="fade-up">
            {cms.Hero_Title || 'Recent Group & Recent Living Ltd.'}
          </h1>
          <p className="lead text-muted max-w-700 mx-auto" data-aos="fade-up" data-aos-delay="100">
            {cms.Hero_Subtitle || "A trusted and respected real estate conglomerate creating thoughtfully designed homes and commercial spaces that enrich people's lives and contribute to better communities in Bangladesh and beyond."}
          </p>
        </div>
      </section>

      <section className="py-5">
        <div className="container py-lg-4">
          <div className="row g-5 align-items-center mb-5">
            <div className="col-lg-6" data-aos="fade-right">
              <div className="glass-card p-4 p-lg-5 text-center shadow-lg">
                <img
                  src="/images/logo.png"
                  alt="Recent Group Logo"
                  className="img-fluid mb-3 brand-logo-img brand-logo-light"
                  style={{ maxHeight: '220px', objectFit: 'contain' }}
                />
                <img
                  src="/images/logo-dark.png"
                  alt="Recent Group Logo"
                  className="img-fluid mb-3 brand-logo-img brand-logo-dark"
                  style={{ maxHeight: '220px', objectFit: 'contain' }}
                />
                <h4 className="fw-bold font-serif mb-1">{cms.Company_Heading || 'Recent Living Ltd.'}</h4>
                <p className="text-success fw-bold fs-5 fst-italic mb-0">{cms.Company_Tagline || 'Better Lifestyle…'}</p>
              </div>
            </div>

            <div className="col-lg-6" data-aos="fade-left">
              <span className="badge bg-success bg-opacity-10 text-success rounded-pill px-3 py-1 fw-bold small mb-3">
                Our Core Philosophy
              </span>
              <h2 className="display-6 fw-bold font-serif mb-3">{cms.Company_Heading || 'Recent Living Ltd.'}</h2>
              <h4 className="text-success fst-italic font-serif mb-4">{cms.Company_Tagline || 'Better Lifestyle…'}</h4>

              <div className="p-4 rounded-3 glass-card mb-4 border-start border-4 border-success">
                <h5 className="fw-bold text-success font-serif mb-2">
                  <i className="bi bi-eye-fill me-2" />Our Vision
                </h5>
                <blockquote className="blockquote fs-6 text-muted mb-2">
                  &ldquo;{cms.Vision_Quote || "To become a trusted and respected real estate company in Bangladesh, creating thoughtfully designed homes and commercial spaces that enrich people's lives and contribute to better communities."}&rdquo;
                </blockquote>
                <p className="small text-muted mb-0">
                  {cms.Vision_Detail || 'We envision a future where every project we develop reflects quality, trust, thoughtful design, and lasting value—creating places where people can truly enjoy a better lifestyle.'}
                </p>
              </div>

              <div className="p-4 rounded-3 glass-card border-start border-4 border-primary">
                <h5 className="fw-bold text-primary font-serif mb-2">
                  <i className="bi bi-compass-fill me-2" />Our Mission
                </h5>
                <blockquote className="blockquote fs-6 text-muted mb-2">
                  &ldquo;{cms.Mission_Text || 'To develop quality residential and commercial projects through trusted partnerships, responsible development, innovative design, and customer-focused service—creating lasting value for landowners, investors, customers, and communities.'}&rdquo;
                </blockquote>
                <p className="small text-muted mb-0">
                  {cms.Philosophy_Text || 'At Recent Living Ltd., we bring together landowners, investors, professionals, architects, engineers, and customers to transform opportunities into successful real estate projects.'}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-top" data-aos="fade-up">
            <div className="text-center max-w-700 mx-auto mb-5">
              <span className="badge-editorial d-inline-block mb-2">Commitments</span>
              <h3 className="display-6 fw-bold font-serif">{cms.Commitments_Title || 'What We Are Committed To'}</h3>
              <p className="text-muted">{cms.Commitments_Subtitle || 'Guiding values that shape our partnerships with landowners, investors, and homeowners.'}</p>
            </div>

            <div className="row g-4">
              {[
                ['Quality Projects', 'Developing quality residential apartments and commercial projects.'],
                ['Joint Venture Partnerships', 'Building strong and transparent Joint Venture partnerships with landowners.'],
                ['Modern Living Spaces', 'Creating practical, attractive, and modern living spaces designed for comfort.'],
                ['Reliable Turnkey Solutions', 'Delivering reliable interior and exterior solutions with Recent Living Interior.'],
                ['Quality & Workmanship', 'Maintaining high standards of quality, civil safety, and workmanship.'],
                ['Long-Term Value', 'Creating long-term value for our customers, investors, and community partners.'],
              ].map(([title, desc]) => (
                <div key={title} className="col-md-6 col-lg-4">
                  <div className="glass-card h-100 p-4 d-flex align-items-start gap-3">
                    <i className="bi bi-check-circle-fill text-success fs-3 mt-1" />
                    <div>
                      <h6 className="fw-bold mb-1">{title}</h6>
                      <p className="text-muted small mb-0">{desc}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
