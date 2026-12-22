import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import Home from '../pages/Home.jsx';
import Login from '../pages/Login.jsx';
import Dashboard from '../pages/Dashboard.jsx';
import RoutePlanner from '../pages/RoutePlanner.jsx';
import MapView from '../pages/MapView.jsx';
import Metrics from '../pages/Metrics.jsx';
import Explanations from '../pages/Explanations.jsx';
import Alternatives from '../pages/Alternatives.jsx';
import Comparisons from '../pages/Comparisons.jsx';
import Simulation from '../pages/Simulation.jsx';
import VehicleManagement from '../pages/VehicleManagement.jsx';
import SavedRoutes from '../pages/SavedRoutes.jsx';
import Profile from '../pages/Profile.jsx';

export function createRouter() {
  return createBrowserRouter([
    {
      path: '/',
      element: <Home />,
    },
    {
      path: '/login',
      element: <Login />,
    },
    {
      path: '/dashboard',
      element: <Dashboard />,
    },
    {
      path: '/route-planner',
      element: <RoutePlanner />,
    },
    {
      path: '/map-view',
      element: <MapView />,
    },
    {
      path: '/metrics',
      element: <Metrics />,
    },
    {
      path: '/explanations',
      element: <Explanations />,
    },
    {
      path: '/alternatives',
      element: <Alternatives />,
    },
    {
      path: '/comparisons',
      element: <Comparisons />,
    },
    {
      path: '/simulation',
      element: <Simulation />,
    },
    {
      path: '/vehicle-management',
      element: <VehicleManagement />,
    },
    {
      path: '/saved-routes',
      element: <SavedRoutes />,
    },
    {
      path: '/profile',
      element: <Profile />,
    },
  ]);
}
