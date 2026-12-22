import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import './styles/main.css';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { RouteProvider } from './context/RouteContext.jsx';
import Layout from './components/Layout.jsx';

import Login from './pages/Login.jsx';
import Dashboard from './pages/Dashboard.jsx';
import RoutePlanner from './pages/RoutePlanner.jsx';
import MapView from './pages/MapView.jsx';
import Metrics from './pages/Metrics.jsx';
import Explanations from './pages/Explanations.jsx';
import Alternatives from './pages/Alternatives.jsx';
import Comparisons from './pages/Comparisons.jsx';
import Simulation from './pages/Simulation.jsx';
import VehicleManagement from './pages/VehicleManagement.jsx';
import SavedRoutes from './pages/SavedRoutes.jsx';
import Profile from './pages/Profile.jsx';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <div style={{ padding: '3rem', textAlign: 'center', color: '#475569' }}>Loading workspace...</div>;
  }
  return user ? children : <Navigate to="/login" replace />;
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />
      <Route path="/" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/planner" element={<RoutePlanner />} />
        <Route path="/map" element={<MapView />} />
        <Route path="/metrics" element={<Metrics />} />
        <Route path="/explanations" element={<Explanations />} />
        <Route path="/alternatives" element={<Alternatives />} />
        <Route path="/comparisons" element={<Comparisons />} />
        <Route path="/simulation" element={<Simulation />} />
        <Route path="/vehicles" element={<VehicleManagement />} />
        <Route path="/saved-routes" element={<SavedRoutes />} />
        <Route path="/profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <AuthProvider>
      <RouteProvider>
        <AppRoutes />
      </RouteProvider>
    </AuthProvider>
  </BrowserRouter>
);
