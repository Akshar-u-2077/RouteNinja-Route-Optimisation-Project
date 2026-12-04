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
    <main>
      <h1>Create a RouteNinja account</h1>

      {message && <p>{message}</p>}
      {error && <p>{error}</p>}

      {!message && (
        <form onSubmit={handleSubmit}>
          <div>
            <label htmlFor="displayName">Display name</label>
            <input
              id="displayName"
              name="displayName"
              type="text"
              value={form.displayName}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              minLength="8"
              required
            />
          </div>

          <div>
            <label htmlFor="confirmPassword">
              Confirm password
            </label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              value={form.confirmPassword}
              onChange={handleChange}
              minLength="8"
              required
            />
          </div>

          <button type="submit" disabled={loading}>
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>
      )}

      <p>
        Already have an account?{' '}
        <Link to="/login">Log in</Link>
      </p>

      {message && (
        <button
          type="button"
          onClick={() => navigate('/login')}
        >
          Go to login
        </button>
      )}
    </main>
  );
}

export default Register;