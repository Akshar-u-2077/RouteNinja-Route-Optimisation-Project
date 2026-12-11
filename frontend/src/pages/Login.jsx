import { useState } from 'react';
import { Link } from 'react-router-dom';
import { loginUser } from '../services/api';

function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await loginUser(email, password);
      const token = response.data.token;

      localStorage.setItem('routeNinjaToken', token);
      onLogin();
    } catch (requestError) {
      console.error('Login failed:', requestError);

      if (requestError.response?.status === 401) {
        setError('Invalid email or password.');
      } else {
        setError('Unable to connect to the server.');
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
      <div className="auth-subtitle">Sign in to your workspace</div>

      {error && <div className="alert-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label htmlFor="email">Email Address</label>
          <input
            id="email"
            type="email"
            placeholder="user@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>

        <button type="submit" disabled={loading} style={{ marginTop: '8px' }}>
          {loading ? 'Signing in...' : 'Sign In'}
        </button>
      </form>

      <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '13px', color: '#64748b' }}>
        Don&apos;t have an account?{' '}
        <Link to="/register" style={{ color: '#2563eb', fontWeight: '600', textDecoration: 'none' }}>
          Create one
        </Link>
      </p>
    </div>
  );
}

export default Login;