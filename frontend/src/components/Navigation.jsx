import { NavLink } from 'react-router-dom';

function Navigation({ onLogout }) {
  return (
    <nav>
      <NavLink to="/dashboard">Dashboard</NavLink>{' '}
      <NavLink to="/profile">Profile</NavLink>{' '}
      <NavLink to="/change-password">Change Password</NavLink>{' '}
      <NavLink to="/vehicles">Vehicles</NavLink>{' '}
      <button type="button" onClick={onLogout}>
        Log out
      </button>
    </nav>
  );
}

export default Navigation;