import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../services/api.js';

export default function Login() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
      navigate('/dashboard');
    } catch (err) {
      setError(getErrorMessage(err, mode === 'login' ? 'Login failed' : 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div className="auth-hero-brand">
          <span className="brand-dot">RN</span>
          <span>RouteNinja</span>
        </div>

        <div>
          <h1>Smart &amp; Explainable Route Optimization</h1>
          <p>
            Plan closed single-vehicle delivery routes using real OpenStreetMap geocoding,
            OSRM road-network distance matrices, Nearest Neighbor, and 2-Opt optimization.
          </p>
          <ul className="auth-feature-list">
            <li>Nominatim geocoding &amp; OSRM real road matrices (2–50 stops)</li>
            <li>Nearest Neighbor &amp; NN + 2-Opt closed TSP tours</li>
            <li>Rule-based explanations &amp; human-vs-algorithm comparison</li>
            <li>User-triggered what-if simulations &amp; INR fuel cost analysis</li>
          </ul>
        </div>

        <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
          Bangalore Institute of Technology &bull; B.Tech CSE Minor Project
        </div>
      </div>

      <div className="auth-panel">
        <div className="auth-card">
          <h2>{mode === 'login' ? 'Sign in to RouteNinja' : 'Create your workspace'}</h2>
          <p className="subtitle">
            {mode === 'login'
              ? 'Enter your credentials to access saved routes and vehicles.'
              : 'Register a free account to plan, compare, and save routes.'}
          </p>

          <div className="auth-tabs">
            <button
              type="button"
              className={mode === 'login' ? 'active' : ''}
              onClick={() => { setMode('login'); setError(''); }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={mode === 'register' ? 'active' : ''}
              onClick={() => { setMode('register'); setError(''); }}
            >
              Register
            </button>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            {mode === 'register' && (
              <div className="form-group">
                <label htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  type="text"
                  placeholder="e.g. Akshara U"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label htmlFor="auth-email">Email Address</label>
              <input
                id="auth-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
              />
            </div>

            <button className="btn btn-primary btn-block" type="submit" disabled={submitting}>
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
