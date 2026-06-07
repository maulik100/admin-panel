import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:8080/api';

const api = axios.create({ baseURL: API_BASE });

// Attach access token and source header to every request
api.interceptors.request.use(config => {
  const token = localStorage.getItem('accessToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  config.headers['X-Source'] = 'ADMIN';
  return config;
});

// Response interceptor: on 401 → try refresh → retry or logout
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach(prom => {
    if (token) prom.resolve(token);
    else prom.reject(error);
  });
  failedQueue = [];
};

api.interceptors.response.use(
  response => response,
  async error => {
    const originalRequest = error.config;

    // Skip refresh for auth endpoints
    if (originalRequest.url.includes('/auth/')) {
      return Promise.reject(error);
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        // Queue requests while refreshing
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then(token => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const refreshToken = localStorage.getItem('refreshToken');
      if (!refreshToken) {
        triggerLogout();
        return Promise.reject(error);
      }

      try {
        const { data } = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken });
        const newAccessToken = data.accessToken;
        localStorage.setItem('accessToken', newAccessToken);
        processQueue(null, newAccessToken);
        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        triggerLogout();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

// Logout handler — set externally by App.jsx
let logoutCallback = null;
export const setLogoutCallback = (cb) => { logoutCallback = cb; };

function triggerLogout() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('sessionToken');
  if (logoutCallback) logoutCallback();
}

// Auth
export const authApi = {
  login: (data) => api.post('/auth/login', data),
  logout: (sessionToken) => api.post('/auth/logout', { sessionToken }),
  refresh: (refreshToken) => api.post('/auth/refresh', { refreshToken }),
};

// Token helpers
export const saveTokens = (accessToken, refreshToken, sessionToken) => {
  localStorage.setItem('accessToken', accessToken);
  localStorage.setItem('refreshToken', refreshToken);
  if (sessionToken) localStorage.setItem('sessionToken', sessionToken);
};

export const clearTokens = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('sessionToken');
};

export const getSessionToken = () => localStorage.getItem('sessionToken');

export const hasValidSession = () => {
  return !!localStorage.getItem('refreshToken');
};

// APIs
export const eventsApi = {
  getAll: () => api.get('/admin/events'),
  create: (data) => api.post('/admin/events', data),
  update: (id, data) => api.put(`/admin/events/${id}`, data),
  delete: (id) => api.delete(`/admin/events/${id}`),
};

export const timingsApi = {
  getAll: () => api.get('/temple-timings'),
  create: (data) => api.post('/admin/temple-timings', data),
  update: (id, data) => api.put(`/admin/temple-timings/${id}`, data),
  delete: (id) => api.delete(`/admin/temple-timings/${id}`),
};

export const newsApi = {
  getAll: () => api.get('/admin/news'),
  create: (data) => api.post('/admin/news', data),
  update: (id, data) => api.put(`/admin/news/${id}`, data),
  delete: (id) => api.delete(`/admin/news/${id}`),
};

export const galleryApi = {
  getAll: (page = 0, size = 10) => api.get(`/gallery?page=${page}&size=${size}`),
  create: (data) => api.post('/admin/gallery', data),
  delete: (id) => api.delete(`/admin/gallery/${id}`),
};

export const facebookApi = {
  getVideos: (limit = 10, offset = 0) => api.get(`/facebook/videos?limit=${limit}&offset=${offset}`),
  getReels: (limit = 10, offset = 0) => api.get(`/facebook/reels?limit=${limit}&offset=${offset}`),
  getPosts: (limit = 20, offset = 0) => api.get(`/facebook/posts?limit=${limit}&offset=${offset}`),
  getPhotos: (limit = 20, offset = 0) => api.get(`/facebook/photos?limit=${limit}&offset=${offset}`),
  exchangeToken: (token) => api.post('/admin/facebook/exchange-token', { token }),
};

export const instagramApi = {
  sync: () => api.post('/instagram/sync'),
  refresh: () => api.post('/instagram/refresh'),
  getMedia: (page = 0, size = 20) => api.get(`/instagram/media?page=${page}&size=${size}`),
  getMediaByDate: (offset = 0, days = 5) => api.get(`/instagram/media/by-date?offset=${offset}&days=${days}`),
  getReels: (page = 0, size = 10) => api.get(`/instagram/reels?page=${page}&size=${size}`),
  getImages: (page = 0, size = 20) => api.get(`/instagram/images?page=${page}&size=${size}`),
  markAdded: (instagramMediaId) => api.post(`/instagram/mark-added/${instagramMediaId}`),
  markRemoved: (instagramMediaId) => api.post(`/instagram/mark-removed/${instagramMediaId}`),
};

export const configApi = {
  getAll: () => api.get('/admin/config'),
  upsert: (data) => api.post('/admin/config', data),
};

export const usersApi = {
  getAll: (page = 0, size = 10, search = '') => api.get(`/admin/users?page=${page}&size=${size}&search=${encodeURIComponent(search)}`),
  delete: (id) => api.delete(`/admin/users/${id}`),
};

export const sessionsApi = {
  getAll: (page = 0, size = 10, days = 0, search = '') => api.get(`/admin/sessions?page=${page}&size=${size}&days=${days}&search=${encodeURIComponent(search)}`),
  getActive: () => api.get('/admin/sessions/active'),
  getByUser: (userId) => api.get(`/admin/sessions/user/${userId}`),
};

export const auditApi = {
  getAll: (page = 0, size = 10, days = 0, search = '') => api.get(`/admin/audit-logs?page=${page}&size=${size}&days=${days}&search=${encodeURIComponent(search)}`),
  getByUser: (userId) => api.get(`/admin/audit-logs/user/${userId}`),
  getByModule: (module) => api.get(`/admin/audit-logs/module/${module}`),
  getBySession: (sessionToken) => api.get(`/admin/audit-logs/session/${sessionToken}`),
  getStats: (days = 7) => api.get(`/admin/audit-stats?days=${days}`),
};

export const sponsorsApi = {
  list:          (page = 0, size = 10, sortBy = 'createdAt', sortDirection = 'DESC') =>
                   api.get(`/sponsors/admin/list?page=${page}&size=${size}&sortBy=${sortBy}&sortDirection=${sortDirection}`),
  getById:       (id) => api.get(`/sponsors/admin/${id}`),
  create:        (formData) => api.post('/sponsors/admin/create', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update:        (id, formData) => api.put(`/sponsors/admin/update/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete:        (id) => api.delete(`/sponsors/admin/delete/${id}`),
  getByStatus:   (status, page = 0, size = 10) => api.get(`/sponsors/admin/status/${status}?page=${page}&size=${size}`),
  updateStatus:  (id, status) => api.patch(`/sponsors/admin/status/${id}?status=${status}`),
  preview:       (id) => api.get(`/sponsors/admin/preview/${id}`),
  search:        (filter) => api.post('/sponsors/admin/search', filter),
  upcoming:      () => api.get('/sponsors/admin/upcoming'),
  expired:       () => api.get('/sponsors/admin/expired'),
};

export default api;
