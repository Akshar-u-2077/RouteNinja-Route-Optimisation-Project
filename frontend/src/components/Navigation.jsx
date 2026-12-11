import { NavLink } from 'react-router-dom';

function Navigation({ onLogout }) {
  return (
    <aside className="routeninja-sidebar">
      <div>
        <div className="sidebar-brand">
          Route<span>Ninja</span>
        </div>
        <nav className="sidebar-nav">
          <NavLink to="/dashboard">
            <span>📊 Dashboard</span>
          </NavLink>
          <NavLink to="/profile">
            <span>👤 Profile</span>
          </NavLink>
          <NavLink to="/change-password">
            <span>🔒 Security</span>
          </NavLink>
          <NavLink to="/vehicles">
            <span>🚚 Vehicles</span>
          </NavLink>
          <NavLink to="/saved-routes">
            <span>🗺️ Saved Routes</span>
          </NavLink>
          <NavLink to="/route-history">
            <span>📜 History</span>
          </NavLink>
          <NavLink to="/preferences">
            <span>⚙️ Preferences</span>
          </NavLink>
          <NavLink to="/route-planning">
            <span>🧭 Plan Route</span>
          </NavLink>
        </nav>
      </div>

      <div className="sidebar-footer">
        <button
          type="button"
          onClick={onLogout}
          className="routeninja-logout-btn"
        >
          <span>🚪 Log out</span>
        </button>
      </div>
    </aside>
  );
}

export default Navigation;