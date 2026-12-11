import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerUser } from '../services/api';

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    displayName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      await registerUser(
        form.email,
        form.password,
        form.displayName
      );

      setMessage(
        'Account created successfully. You can now log in.'
      );

      setForm({
        displayName: '',
        email: '',
        password: '',
        confirmPassword: ''
      });
    } catch (requestError) {
      console.error('Registration failed:', requestError);

      if (requestError.response?.status === 409) {
        setError('An account with this email already exists.');
      } else if (requestError.response?.status === 400) {
        setError(
          requestError.response?.data?.error ||
            'Please provide valid registration details.'
        );
      } else {
        setError('Unable to create the account.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card">
      <div className="auth-brand">
        Route<span>Ninja</span>
      </div>
      <div className="auth-subtitle">Create your RouteNinja account</div>

      {message && <div className="alert-success">{message}</div>}
      {error && <div className="alert-error">{error}</div>}

      {!message ? (
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="displayName">Display Name</label>
            <input
              id="displayName"
              name="displayName"
              type="text"
              placeholder="John Doe"
              value={form.displayName}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="user@example.com"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              placeholder="••••••••"
              value={form.password}
              onChange={handleChange}
              minLength="8"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              placeholder="••••••••"
              value={form.confirmPassword}
              onChange={handleChange}
              minLength="8"
              required
            />
          </div>

          <button type="submit" disabled={loading} style={{ marginTop: '8px' }}>
            {loading ? 'Creating account...' : 'Create Account'}
          </button>
        </form>
      ) : (
        <button
          type="button"
          className="btn-primary"
          onClick={() => navigate('/login')}
          style={{ width: '100%', marginTop: '10px' }}
        >
          Go to Sign In
        </button>
      )}

      <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '13px', color: '#64748b' }}>
        Already have an account?{' '}
        <Link to="/login" style={{ color: '#2563eb', fontWeight: '600', textDecoration: 'none' }}>
          Sign In
        </Link>
      </p>
    </div>
  );
}

export default Register;
