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

export default api;
