import { Link } from 'react-router-dom';
import { Button } from 'react-bootstrap';
import './styles/main.css';

function Header() {
  return (
    <header className="app-header">
      <div className="header-left">
        <Link to="/" className="header-title">RouteNinja</Link>
      </div>
      <div className="header-right">
        {localStorage.getItem('token') ? (
          <>
            <Link to="/dashboard" className="header-link">Dashboard</Link>
            <Link to="/route-planner" className="header-link">Route Planner</Link>
            <Link to="/vehicle-management" className="header-link">Vehicles</Link>
            <Link to="/saved-routes" className="header-link">Saved Routes</Link>
            <Button onClick={() => localStorage.removeItem('token')} size="sm" className="btn-logout">
              Sign Out
            </Button>
          </>
        ) : (
          <>
            <Link to="/login" className="header-link">Sign In</Link>
            <Link to="/register" className="header-link">Register</Link>
          </>
        )}
      </div>
    </header>
  );
}

export default Header;
