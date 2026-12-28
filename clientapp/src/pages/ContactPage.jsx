import React, { useState } from 'react';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';
import InteractiveMap, { getGoogleMapsUrl } from '../components/InteractiveMap';

export default function ContactPage() {
  const { siteContent } = useApp();
  const cms = siteContent?.contact || {};
  const [form, setForm] = useState({
    targetedConcern: 'Recent Group Corporate',
    clientName: '',
    emailAddress: '',
    phoneNumber: '',
    subject: '',
    message: '',
  });
  const [status, setStatus] = useState({ loading: false, type: '', text: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ loading: true, type: '', text: '' });
    try {
      const res = await api.submitContact(form);
      setStatus({ loading: false, type: 'success', text: res.message });
      setForm({
        targetedConcern: 'Recent Group Corporate',
        clientName: '',
        emailAddress: '',
        phoneNumber: '',
        subject: '',
        message: '',
      });
    } catch (err) {
      setStatus({ loading: false, type: 'danger', text: err.message || 'Failed to send inquiry.' });
    }
  };

  return (
    <>
      <section className="py-5 border-bottom">
        <div className="container py-lg-4 text-center">
          <span className="badge-editorial d-inline-block mb-3" data-aos="fade-down">
            {cms.Hero_Badge || 'Advisory & Inquiries'}
          </span>
          <h1 className="display-4 fw-bold mb-3 font-serif" data-aos="fade-up">
            {cms.Hero_Title || 'Contact Recent Group'}
          </h1>
          <p className="lead text-muted max-w-700 mx-auto" data-aos="fade-up" data-aos-delay="100">
            {cms.Hero_Subtitle || 'Connect with Recent Group corporate headquarters or direct your inquiry to our specialized sister concerns: Recent Properties Ltd, Recent Living Ltd, or Recent Living Interior.'}
          </p>
        </div>
      </section>

      <section className="py-5">
        <div className="container">
          <div className="row g-5">
            <div className="col-lg-5">
              <div className="glass-card p-4 p-lg-5 h-100 d-flex flex-column justify-content-between">
                <div>
                  <span className="badge-editorial d-inline-block mb-3">Corporate Office</span>
                  <h3 className="fw-bold mb-4 font-serif">{cms.Office_Title || 'Recent Group Tower'}</h3>

                  <div className="d-flex flex-column gap-4 text-muted">
                    <div className="d-flex align-items-start gap-3">
                      <div
                        className="rounded-circle bg-primary bg-opacity-10 text-primary fs-5 flex-shrink-0 d-inline-flex align-items-center justify-content-center"
                        style={{ width: '48px', height: '48px' }}
                      >
                        <i className="bi bi-geo-alt-fill" />
                      </div>
                      <div>
                        <h6 className="fw-bold text-body mb-1">Corporate Address</h6>
                        <p className="mb-0 small">{cms.Office_Address || 'Recent Group Corporate Tower, Road 11, Banani / Gulshan, Dhaka 1213, Bangladesh'}</p>
                      </div>
                    </div>

                    <div className="d-flex align-items-start gap-3">
                      <div
                        className="rounded-circle bg-primary bg-opacity-10 text-primary fs-5 flex-shrink-0 d-inline-flex align-items-center justify-content-center"
                        style={{ width: '48px', height: '48px' }}
                      >
                        <i className="bi bi-telephone-fill" />
                      </div>
                      <div>
                        <h6 className="fw-bold text-body mb-1">Telephone Enquiries</h6>
                        <p className="mb-0 small">{cms.Office_Phone || '+880 2 9876543 / +880 1711 000000'}</p>
                      </div>
                    </div>

                    <div className="d-flex align-items-start gap-3">
                      <div
                        className="rounded-circle bg-primary bg-opacity-10 text-primary fs-5 flex-shrink-0 d-inline-flex align-items-center justify-content-center"
                        style={{ width: '48px', height: '48px' }}
                      >
                        <i className="bi bi-envelope-fill" />
                      </div>
                      <div>
                        <h6 className="fw-bold text-body mb-1">General Email</h6>
                        <p className="mb-0 small">{cms.Office_Email || 'info@recentgroup.com'}</p>
                      </div>
                    </div>

                    <div className="d-flex align-items-start gap-3">
                      <div
                        className="rounded-circle bg-primary bg-opacity-10 text-primary fs-5 flex-shrink-0 d-inline-flex align-items-center justify-content-center"
                        style={{ width: '48px', height: '48px' }}
                      >
                        <i className="bi bi-clock-fill" />
                      </div>
                      <div>
                        <h6 className="fw-bold text-body mb-1">Business Hours</h6>
                        <p className="mb-0 small">{cms.Operating_Hours || 'Saturday - Thursday: 09:30 AM - 07:00 PM BST'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-lg-7">
              <div className="glass-card p-4 p-lg-5">
                <h3 className="fw-bold mb-2 font-serif">{cms.Inquiry_Heading || 'Send an Inquiry'}</h3>
                <p className="text-muted mb-4 small">{cms.Inquiry_Subtitle || 'Select the relevant sister concern or submit to Recent Group corporate.'}</p>

                <form onSubmit={handleSubmit}>
                  <div className="row g-3">
                    <div className="col-12">
                      <label className="form-label small fw-semibold">Target Concern / Subsidiary</label>
                      <select
                        className="form-select rounded-3 py-2"
                        value={form.targetedConcern}
                        onChange={(e) => setForm({ ...form, targetedConcern: e.target.value })}
                      >
                        <option value="Recent Group Corporate">Recent Group Corporate (General Inquiries)</option>
                        <option value="Recent Properties Ltd">Recent Properties Ltd (Land &amp; Commercial)</option>
                        <option value="Recent Living Ltd">Recent Living Ltd (Residential &amp; JV)</option>
                        <option value="Recent Living Interior">Recent Living Interior (Interiors)</option>
                      </select>
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Full Name *</label>
                      <input
                        type="text"
                        className="form-control rounded-3 py-2"
                        placeholder="Full Name"
                        value={form.clientName}
                        onChange={(e) => setForm({ ...form, clientName: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Email Address *</label>
                      <input
                        type="email"
                        className="form-control rounded-3 py-2"
                        placeholder="name@email.com"
                        value={form.emailAddress}
                        onChange={(e) => setForm({ ...form, emailAddress: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Phone Number</label>
                      <input
                        type="tel"
                        className="form-control rounded-3 py-2"
                        placeholder="+880 1711 000000"
                        value={form.phoneNumber}
                        onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })}
                      />
                    </div>
                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Subject *</label>
                      <input
                        type="text"
                        className="form-control rounded-3 py-2"
                        placeholder="Property Inquiry / Viewing Request"
                        value={form.subject}
                        onChange={(e) => setForm({ ...form, subject: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-12">
                      <label className="form-label small fw-semibold">Message *</label>
                      <textarea
                        rows="5"
                        className="form-control rounded-3"
                        placeholder="Please describe your requirements..."
                        value={form.message}
                        onChange={(e) => setForm({ ...form, message: e.target.value })}
                        required
                      />
                    </div>
                    <div className="col-12 mt-4">
                      <button type="submit" disabled={status.loading} className="btn btn-primary rounded-pill px-5 py-3 w-100 fw-bold shadow-sm">
                        <i className="bi bi-send-fill me-2" />
                        {status.loading ? 'Submitting...' : 'Submit Inquiry'}
                      </button>
                      {status.text && <div className={`alert alert-${status.type} mt-3`}>{status.text}</div>}
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>

          <div className="mt-5 glass-card p-3 p-md-4">
            <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
              <div>
                <h5 className="fw-bold font-serif mb-0">
                  <i className="bi bi-geo-alt-fill text-primary me-2" />Corporate Office Location Map
                </h5>
                <small className="text-muted">Road 11, Banani / Gulshan, Dhaka 1213, Bangladesh</small>
              </div>
              <a
                href={getGoogleMapsUrl(23.7937, 90.4066, 'Road 11 Banani Dhaka 1213 Bangladesh')}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline-primary btn-sm rounded-pill px-3 fw-semibold"
              >
                <i className="bi bi-map-fill me-1" />Open in Google Maps
              </a>
            </div>
            <InteractiveMap
              height="400px"
              zoom={15}
              openFirstPopup
              locations={[
                {
                  name: 'Recent Group Corporate Tower',
                  label: 'Recent Living Ltd',
                  address: 'Road 11, Banani / Gulshan, Dhaka 1213, Bangladesh',
                  lat: 23.7937,
                  lng: 90.4066,
                  statusText: 'Ongoing',
                },
              ]}
            />
          </div>
        </div>
      </section>
    </>
  );
}
