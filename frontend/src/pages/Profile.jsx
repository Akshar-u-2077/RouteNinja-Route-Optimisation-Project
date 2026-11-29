import { useEffect, useState } from 'react';
import { getProfile, updateProfile } from '../services/api';

function Profile() {
  const [profile, setProfile] = useState(null);
  const [displayName, setDisplayName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await getProfile();
        const user = response.data.user;

        setProfile(user);
        setDisplayName(user.displayName || '');
        setContactNumber(user.contactNumber || '');
      } catch (requestError) {
        console.error('Profile request failed:', requestError);
        setError('Unable to load your profile.');
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setMessage('');
    setError('');
    setSaving(true);

    try {
      const response = await updateProfile({
        displayName,
        contactNumber
      });

      setProfile((currentProfile) => ({
        ...currentProfile,
        ...response.data.profile
      }));

      setMessage('Profile updated successfully.');
    } catch (requestError) {
      console.error('Profile update failed:', requestError);
      setError(
        requestError.response?.data?.error ||
          'Unable to update your profile.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p>Loading profile...</p>;
  }

  if (error && !profile) {
    return <p>{error}</p>;
  }

  return (
    <main>
      <h1>My Profile</h1>

      {error && <p>{error}</p>}
      {message && <p>{message}</p>}

      <section>
        <p>
          <strong>Email:</strong> {profile.email}
        </p>

        <p>
          <strong>Account status:</strong> {profile.status}
        </p>

        <p>
          <strong>Member since:</strong>{' '}
          {new Date(profile.createdAt).toLocaleDateString()}
        </p>
      </section>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="displayName">Display name</label>
          <input
            id="displayName"
            type="text"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="contactNumber">Contact number</label>
          <input
            id="contactNumber"
            type="tel"
            value={contactNumber}
            onChange={(event) => setContactNumber(event.target.value)}
          />
        </div>

        <button type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save changes'}
        </button>
      </form>
    </main>
  );
}

export default Profile;

