import { NavLink } from 'react-router-dom';
function Navigation({ onLogout }) {
  return (
    <nav>
      <NavLink to="/dashboard">Dashboard</NavLink>{' '}
      <NavLink to="/profile">Profile</NavLink>{' '}
      <NavLink to="/change-password">Change Password</NavLink>{' '}
      <NavLink to="/vehicles">Vehicles</NavLink>{' '}
      <NavLink to="/saved-routes">Saved Routes</NavLink>{' '}
      <NavLink to="/route-history">Route History</NavLink>{' '}
      <NavLink to="/preferences">Preferences</NavLink>{' '}
      <NavLink to="/route-planning">Plan a Route</NavLink>{' '}
      <button type="button" onClick={onLogout}>
        Log out
      </button>
    </nav>
  );
}
export default Navigation;