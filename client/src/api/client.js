import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  timeout: 8000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('roomcraft_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
};

export const catalogApi = {
  getAll: () => api.get('/catalog'),
};

export const templatesApi = {
  getAll: () => api.get('/templates'),
};

export const designsApi = {
  getAll: () => api.get('/designs'),
  create: (data) => api.post('/designs', data),
  update: (id, data) => api.put(`/designs/${id}`, data),
  remove: (id) => api.delete(`/designs/${id}`),
  getPublic: (id) => api.get(`/designs/public/${id}`),
  generateFromImage: (data) => api.post('/designs/generate-from-image', data, { timeout: 25000 }),
};

export default api;
