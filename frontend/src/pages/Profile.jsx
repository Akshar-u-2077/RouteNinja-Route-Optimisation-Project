import React, { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function Profile() {
  const { refreshUser } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [defaultAlgo, setDefaultAlgo] = useState('nearest_neighbor_2opt');
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/users/profile'), api.get('/workspace/preferences')])
      .then(([pRes, prefRes]) => {
        const u = pRes.data.user;
        setName(u.name || '');
        setEmail(u.email || '');
        setPhone(u.phone || '');
        setAddress(u.address || '');
        setDefaultAlgo(prefRes.data.preferences?.default_algorithm || 'nearest_neighbor_2opt');
      })
      .catch((err) => setError(getErrorMessage(err, 'Failed to load profile')));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setSuccess('');
    try {
      const [pRes] = await Promise.all([
        api.put('/users/profile', { name, phone, address }),
        api.put('/workspace/preferences', { default_algorithm: defaultAlgo }),
      ]);
      refreshUser(pRes.data.user);
      setSuccess('Profile and preferences saved.');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save profile'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Profile &amp; Preferences</h1>
          <p>Update your account details and default routing preferences.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="card" style={{ maxWidth: 640 }}>
        <form onSubmit={handleSave}>
          <div className="form-group">
            <label>Full Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Email Address</label>
            <input type="email" value={email} disabled />
          </div>
          <div className="form-group">
            <label>Phone</label>
            <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Optional" />
          </div>
          <div className="form-group">
            <label>Address</label>
            <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Optional" />
          </div>
          <div className="form-group">
            <label>Default Optimization Algorithm</label>
            <select value={defaultAlgo} onChange={(e) => setDefaultAlgo(e.target.value)}>
              <option value="nearest_neighbor_2opt">Nearest Neighbor + 2-Opt</option>
              <option value="nearest_neighbor">Nearest Neighbor</option>
            </select>
          </div>
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}
