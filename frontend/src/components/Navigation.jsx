import { NavLink } from 'react-router-dom';

function Navigation({ onLogout }) {
  return (
    <header className="routeninja-nav">
      <div className="nav-brand">
        Route<span>Ninja</span>
      </div>
      <nav className="nav-links">
        <NavLink to="/dashboard">Dashboard</NavLink>
        <NavLink to="/profile">Profile</NavLink>
        <NavLink to="/change-password">Security</NavLink>
        <NavLink to="/vehicles">Vehicles</NavLink>
        <NavLink to="/saved-routes">Saved Routes</NavLink>
        <NavLink to="/route-history">History</NavLink>
        <NavLink to="/preferences">Preferences</NavLink>
        <button
          type="button"
          onClick={onLogout}
          className="nav-logout"
        >
          Log out
        </button>
      </nav>
    </header>
  );
}

export default Navigation;