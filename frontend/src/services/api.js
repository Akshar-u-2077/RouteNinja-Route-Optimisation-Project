import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('routeNinjaToken');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export const getDashboard = () => {
  return api.get('/api/v1/dashboard');
};

export const loginUser = (email, password) => {
  return api.post('/api/v1/auth/login', {
    email,
    password
  });
};

export const registerUser = (
  email,
  password,
  displayName
) => {
  return api.post('/api/v1/auth/register', {
    email,
    password,
    displayName
  });
};

export const getProfile = () => {
  return api.get('/api/v1/account/profile');
};

export const updateProfile = (profileData) => {
  return api.patch('/api/v1/account/profile', profileData);
};

export const changePassword = (currentPassword, newPassword) => {
  return api.patch('/api/v1/account/password', {
    currentPassword,
    newPassword
  });
};

export const getVehicles = () => {
  return api.get('/api/v1/vehicles');
};

export const createVehicle = (vehicleData) => {
  return api.post('/api/v1/vehicles', vehicleData);
};

export const updateVehicle = (vehicleId, vehicleData) => {
  return api.patch(`/api/v1/vehicles/${vehicleId}`, vehicleData);
};

export const deleteVehicle = (vehicleId) => {
  return api.delete(`/api/v1/vehicles/${vehicleId}`);
};

export const getSavedRoutes = () => {
  return api.get('/api/v1/saved-routes');
};

export const getSavedRoute = (savedRouteId) => {
  return api.get(`/api/v1/saved-routes/${savedRouteId}`);
};

export const createSavedRoute = (routeData) => {
  return api.post('/api/v1/saved-routes', routeData);
};

export const deleteSavedRoute = (savedRouteId) => {
  return api.delete(`/api/v1/saved-routes/${savedRouteId}`);
};

export const getRouteHistory = () => {
  return api.get('/api/v1/route-history');
};

export const getRouteHistoryEntry = (historyId) => {
  return api.get(`/api/v1/route-history/${historyId}`);
};

export const createRouteHistory = (historyData) => {
  return api.post('/api/v1/route-history', historyData);
};

export const getPreferences = () => {
  return api.get('/api/v1/preferences');
};

export const updatePreferences = (preferencesData) => {
  return api.patch('/api/v1/preferences', preferencesData);
};

export default api;
