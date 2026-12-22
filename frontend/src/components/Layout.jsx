import React from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const NAV_GROUPS = [
  {
    label: 'Workspace',
    items: [
      { to: '/dashboard', label: 'Dashboard' },
      { to: '/planner', label: 'Route Planner' },
      { to: '/map', label: 'Map & Sequence' },
      { to: '/metrics', label: 'Metrics' },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { to: '/explanations', label: 'Explanations' },
      { to: '/alternatives', label: 'Alternatives' },
      { to: '/comparisons', label: 'Human Comparison' },
      { to: '/simulation', label: 'What-If Simulation' },
    ],
  },
  {
    label: 'Fleet & History',
    items: [
      { to: '/vehicles', label: 'Vehicles & Cost' },
      { to: '/saved-routes', label: 'Saved Routes' },
      { to: '/profile', label: 'Profile & Prefs' },
    ],
  },
];

const TITLES = {
  '/dashboard': 'Dashboard',
  '/planner': 'Route Planner',
  '/map': 'Interactive Map & Sequence',
  '/metrics': 'Optimization Metrics',
  '/explanations': 'Route Explanations',
  '/alternatives': 'Route Alternatives',
  '/comparisons': 'Human vs Algorithm Comparison',
  '/simulation': 'What-If Simulation',
  '/vehicles': 'Vehicles & Fuel Cost Analysis',
  '/saved-routes': 'Saved Routes & History',
  '/profile': 'Profile & Preferences',
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <span className="brand-dot">RN</span>
          <span>RouteNinja</span>
        </div>

        <nav className="sidebar-nav">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <div className="sidebar-section-label">{group.label}</div>
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <strong>{user?.name || 'User'}</strong>
            <span>{user?.email || ''}</span>
          </div>
          <button className="btn btn-secondary btn-sm btn-block" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-title">{TITLES[location.pathname] || 'RouteNinja'}</div>
          <div className="topbar-right">
            <span className="badge badge-primary">Single-Vehicle Closed TSP</span>
            <span className="badge badge-neutral">2–50 Stops</span>
          </div>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
