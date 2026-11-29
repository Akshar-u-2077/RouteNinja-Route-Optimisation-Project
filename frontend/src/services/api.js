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

export default api;
