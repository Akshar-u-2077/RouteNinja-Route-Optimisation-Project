import { useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes
} from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Login from './pages/Login';
import Profile from './pages/Profile';
import ChangePassword from './pages/ChangePassword';
import Vehicles from './pages/Vehicles';
import SavedRoutes from './pages/SavedRoutes';
import RouteHistory from './pages/RouteHistory';
import Navigation from './components/Navigation';
import Preferences from './pages/Preferences';
import Register from './pages/Register';
import RoutePlanning from './pages/RoutePlanning';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(
    Boolean(localStorage.getItem('routeNinjaToken'))
  );

  const handleLogin = () => {
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('routeNinjaToken');
    setIsAuthenticated(false);
  };

  const renderAuthenticatedPage = (page) => (
    <>
      <Navigation onLogout={handleLogout} />
      {page}
    </>
  );

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={
            isAuthenticated ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Login onLogin={handleLogin} />
            )
          }
        />

        <Route
          path="/dashboard"
          element={
            isAuthenticated ? (
              renderAuthenticatedPage(<Dashboard />)
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route
          path="/"
          element={
            <Navigate
              to={isAuthenticated ? '/dashboard' : '/login'}
              replace
            />
          }
        />

        <Route
          path="*"
          element={
            <Navigate
              to={isAuthenticated ? '/dashboard' : '/login'}
              replace
            />
          }
        />

        <Route
          path="/profile"
          element={
            isAuthenticated ? (
              renderAuthenticatedPage(<Profile />)
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route
          path="/change-password"
          element={
            isAuthenticated ? (
              renderAuthenticatedPage(<ChangePassword />)
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route
          path="/vehicles"
          element={
            isAuthenticated ? (
              renderAuthenticatedPage(<Vehicles />)
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route
          path="/saved-routes"
          element={
            isAuthenticated ? (
              renderAuthenticatedPage(<SavedRoutes />)
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route
          path="/route-history"
          element={
            isAuthenticated ? (
              renderAuthenticatedPage(<RouteHistory />)
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route
          path="/preferences"
          element={
            isAuthenticated ? (
              renderAuthenticatedPage(<Preferences />)
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route
          path="/register"
          element={
            isAuthenticated ? (
              <Navigate to="/dashboard" replace />
            ) : (
              <Register />
            )
          }
        />

        <Route
          path="/route-planning"
          element={
            isAuthenticated ? (
              renderAuthenticatedPage(<RoutePlanning />)
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
