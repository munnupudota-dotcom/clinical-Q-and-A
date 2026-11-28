// src/services/api.js
import axios from 'axios';
import toast from 'react-hot-toast';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    const message =
      error.response?.data?.detail ||
      error.response?.data?.message ||
      error.message ||
      'An error occurred';
    if (error.config?.url?.includes('/api/auth/login')) {
      return Promise.reject(error);
    }
    toast.error(message);
    return Promise.reject(error);
  }
);

// ============ AUTH ============
export const authAPI = {
  login: async (email, password) => {
    const res = await api.post('/api/auth/login', { email, password });
    const { access_token, refresh_token, user } = res.data;
    localStorage.setItem('accessToken', access_token);
    localStorage.setItem('refreshToken', refresh_token);
    localStorage.setItem('user', JSON.stringify(user));
    return res.data;
  },

  register: async (payload) => {
    const res = await api.post('/api/auth/register', payload);
    return res.data;
  },

  me: async () => {
    const res = await api.get('/api/auth/me');
    return res.data;
  },

  logout: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
  },
};

// ============ PATIENTS ============
export const patientAPI = {
  getAll: async () => {
    const res = await api.get('/api/patients/');
    return res.data;
  },
  get: async (patientId) => {
    const res = await api.get(`/api/patients/${patientId}`);
    return res.data;
  },
  create: async (payload) => {
    const res = await api.post('/api/patients/', payload);
    return res.data;
  },
  delete: async (patientId) => {
    const res = await api.delete(`/api/patients/${patientId}`);
    return res.data;
  },
};

// ============ UPLOAD ============
export const uploadAPI = {
  uploadPDF: async (patientId, file, documentType = 'prescription') => {
    const form = new FormData();
    form.append('file', file);
    form.append('document_type', documentType);

    const res = await api.post(`/api/upload/${patientId}`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => {
        const pct = Math.round((e.loaded * 100) / e.total);
        window.dispatchEvent(
          new CustomEvent('uploadProgress', { detail: { percent: pct } })
        );
      },
    });
    return res.data;
  },
};

// ============ CHAT ============
export const chatAPI = {
  send: async (patientId, message) => {
    const res = await api.post(`/api/chat/${patientId}`, {
      message,
      patient_id: patientId,
    });
    return res.data;
  },

  getHistory: async (patientId) => {
    const res = await api.get(`/api/chat/${patientId}/history`);
    return res.data;
  },

  getAllHistory: async () => {
    const res = await api.get(`/api/chat/history/all`);
    return res.data;
  },
};

// ============ EVIDENCE / TIMELINE ============
export const evidenceAPI = {
  getTimeline: async (patientId) => {
    return { data: [] };
  },
};

export default api;
