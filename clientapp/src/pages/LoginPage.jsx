import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useApp } from '../context/AppContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { setUser } = useApp();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.login({ email, password, rememberMe });
      setUser({ isAuthenticated: true, ...res, loading: false });
      navigate('/admin');
    } catch (err) {
      setError(err.message || 'Invalid login attempt.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-5 my-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-md-6 col-lg-5 col-xl-4">
            <div className="glass-card p-4 p-sm-5 shadow-lg" data-aos="zoom-in">
              <div className="text-center mb-4">
                <span className="d-inline-flex p-3 rounded-circle bg-primary bg-opacity-10 text-primary mb-3">
                  <i className="bi bi-shield-lock-fill fs-2" />
                </span>
                <h4 className="fw-bold mb-1">Staff Portal Login</h4>
                <p className="text-muted small">Enter your authorized management credentials</p>
              </div>

              {error && <div className="alert alert-danger small p-2 mb-3">{error}</div>}

              <form onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label small fw-semibold">Email Address</label>
                  <div className="input-group">
                    <span className="input-group-text bg-body text-muted">
                      <i className="bi bi-envelope" />
                    </span>
                    <input
                      type="email"
                      className="form-control rounded-end-3"
                      placeholder="name@recentliving.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div className="mb-3">
                  <label className="form-label small fw-semibold">Password</label>
                  <div className="input-group">
                    <span className="input-group-text bg-body text-muted">
                      <i className="bi bi-key" />
                    </span>
                    <input
                      type={showPwd ? 'text' : 'password'}
                      className="form-control"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowPwd(!showPwd)}
                      title="Show/Hide Password"
                    >
                      <i className={`bi ${showPwd ? 'bi-eye-slash' : 'bi-eye'}`} />
                    </button>
                  </div>
                </div>

                <div className="form-check mb-4">
                  <input
                    id="rememberMeCheck"
                    type="checkbox"
                    className="form-check-input"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <label htmlFor="rememberMeCheck" className="form-check-label small">
                    Remember me
                  </label>
                </div>

                <button type="submit" disabled={loading} className="btn btn-primary rounded-pill w-100 py-3 fw-bold shadow-sm">
                  <i className="bi bi-box-arrow-in-right me-2" />
                  {loading ? 'Signing In...' : 'Sign In to Dashboard'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
