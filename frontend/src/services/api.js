import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const adminToken = localStorage.getItem('adminToken');
  if (adminToken && config.url?.startsWith('/admin') || config.url?.startsWith('/auth')) {
    config.headers.Authorization = `Bearer ${adminToken}`;
  }
  return config;
});

export const publicApi = {
  getConfig: () => api.get('/public/config'),
  registerOrLookup: (data) => api.post('/public/register', data),
  verifyOtp: (data) => api.post('/public/verify-otp', data),
  getPass: (guestToken) =>
    api.get('/public/pass', {
      headers: { Authorization: `Bearer ${guestToken}` },
    }),
  uploadPhoto: (formData) => api.post('/public/upload-photo', formData),
};

export const authApi = {
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  listStaff: () => api.get('/auth/staff'),
  createStaff: (data) => api.post('/auth/staff', data),
};

export const adminApi = {
  getDashboard: () => api.get('/admin/dashboard'),
  getCommonQR: () => api.get('/admin/common-qr'),
  updateCommonQR: (data) => api.put('/admin/common-qr', data),
  getEvents: () => api.get('/admin/events'),
  createEvent: (data) => api.post('/admin/events', data),
  updateEvent: (id, data) => api.put(`/admin/events/${id}`, data),
  deleteEvent: (id) => api.delete(`/admin/events/${id}`),
  getTables: (params) => api.get('/admin/tables', { params }),
  createTable: (data) => api.post('/admin/tables', data),
  updateTable: (id, data) => api.put(`/admin/tables/${id}`, data),
  deleteTable: (id) => api.delete(`/admin/tables/${id}`),
  getTableGuests: (id) => api.get(`/admin/tables/${id}/guests`),
  assignTable: (data) => api.post('/admin/tables/assign', data),
  getGuests: (params) => api.get('/admin/guests', { params }),
  createGuest: (data) => api.post('/admin/guests', data),
  updateGuest: (id, data) => api.put(`/admin/guests/${id}`, data),
  deleteGuest: (id) => api.delete(`/admin/guests/${id}`),
  previewImport: (formData) => api.post('/admin/guests/import-preview', formData),
  importGuestsMapped: (guests) => api.post('/admin/guests/import', { guests }),
  importGuests: (formData) => api.post('/admin/guests/import', formData),
  exportGuests: () => api.get('/admin/guests/export', { responseType: 'blob' }),
  getScanLogs: (params) => api.get('/admin/scan-logs', { params }),
  getAuditLogs: () => api.get('/admin/audit-logs'),
  getSettings: () => api.get('/admin/settings'),
  updateSettings: (data) => api.put('/admin/settings', data),
  downloadQRPng: () => api.get('/admin/common-qr/download/png', { responseType: 'blob' }),
  downloadQRPdf: () => api.get('/admin/common-qr/download/pdf', { responseType: 'blob' }),
  getPhotos: () => api.get('/admin/photos'),
  deletePhoto: (id) => api.delete(`/admin/photos/${id}`),
};

export default api;
