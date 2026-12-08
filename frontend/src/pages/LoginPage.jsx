import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { apiRequest } from '../api/api';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('customer@swiftparcel.test');
  const [password, setPassword] = useState('Customer@123');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (token) {
    return <Navigate to={role === 'agent' ? '/agent' : '/my-parcels'} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const payload = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });

      login(payload);
      navigate(payload.role === 'agent' ? '/agent' : '/my-parcels', {
        replace: true
      });
    } catch (requestError) {
      setError(requestError.message || 'Login failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-layout">
      <section className="login-hero">
        <span className="hero-kicker">SwiftParcel · Set A</span>
        <h1>Send it. Track it. Done.</h1>
        <p>
          Book a parcel in seconds, follow its journey across the SwiftParcel
          network, and keep every delivery update in one place.
        </p>

        <div className="hero-stats">
          <div>
            <strong>3</strong>
            <span>Regional hubs</span>
          </div>
          <div>
            <strong>2</strong>
            <span>Service speeds</span>
          </div>
          <div>
            <strong>24×7</strong>
            <span>Tracking access</span>
          </div>
        </div>

        <div className="hero-route" aria-hidden="true">
          <span className="route-dot" />
          <span className="route-line" />
          <span className="route-package">📦</span>
          <span className="route-line" />
          <span className="route-dot route-dot-end" />
        </div>
      </section>

      <section className="auth-card">
        <div className="auth-card-heading">
          <span className="eyebrow">Welcome back</span>
          <h2>Login to your account</h2>
          <p>Use your SwiftParcel customer or agent credentials.</p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} className="form-stack">
          <label className="field">
            <span>Email address</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
          </label>

          <button className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <div className="demo-credentials">
          <p className="eyebrow">Seed accounts for demonstration</p>
          <div className="credential-row">
            <span>Customer</span>
            <code>customer@swiftparcel.test / Customer@123</code>
          </div>
          <div className="credential-row">
            <span>Agent</span>
            <code>agent@swiftparcel.test / Agent@123</code>
          </div>
        </div>
      </section>
    </div>
  );
}
