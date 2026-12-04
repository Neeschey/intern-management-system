import axios from 'axios';

// In dev, '/api' goes through the Vite proxy. In production, set VITE_API_URL to the deployed backend.
const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

// Attach the login token ("wristband") to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Expired token or deactivated account: drop the token and go back to login.
api.interceptors.response.use(null, (err) => {
  if (err.response?.status === 401 && localStorage.getItem('token')) {
    localStorage.removeItem('token');
    if (location.pathname !== '/login') location.assign('/login');
  }
  return Promise.reject(err);
});

// Turn any API error into a readable message.
export const errMsg = (err) => err.response?.data?.message || err.message || 'Something went wrong';

export default api;
