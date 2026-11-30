import axios from 'axios';
import { API_BASE_URL, API_TIMEOUT } from '../config';
import { getSession } from '../storage/authStorage';

const unauthorizedListeners = new Set();

/** Subscribe to global 401s (used by AuthContext to clear stale sessions). */
export function onUnauthorized(listener) {
  unauthorizedListeners.add(listener);
  return () => unauthorizedListeners.delete(listener);
}

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'ApiError';
    this.status = status || 0;
    this.data = data;
  }
}

function toApiError(error) {
  if (error instanceof ApiError) return error;
  const status = error?.response?.status || 0;
  const data = error?.response?.data;
  const detail = data?.details?.[0]?.message || data?.error || data?.message;
  let message = detail;

  if (status === 401) message = message || 'Your session has expired. Please sign in again.';
  else if (status === 403) message = message || 'You do not have permission to do that.';
  else if (status === 404) message = message || 'The requested item was not found.';
  else if (status >= 500) message = message || 'The server had a problem. Please try again shortly.';
  else if (!status && error?.code === 'ECONNABORTED') message = 'The server took too long to respond.';
  else if (!status) message = 'Unable to reach the server. Check your connection and API URL.';

  return new ApiError(String(message || 'Something went wrong.'), status, data);
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (config) => {
  const { token } = await getSession();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error?.response?.status === 401) {
      unauthorizedListeners.forEach((listener) => {
        try {
          listener();
        } catch {
          // A broken listener must not swallow the original error.
        }
      });
    }
    return Promise.reject(toApiError(error));
  },
);

export const authApi = {
  login: (payload) => api.post('/auth/login', payload),
  register: (payload) => api.post('/auth/register', payload),
  me: () => api.get('/auth/me'),
  verifyEmail: (token) => api.get('/auth/verify-email', { params: { token } }),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post('/auth/reset-password', { token, password }),
};

export const listingsApi = {
  getAll: (params = {}) => api.get('/listings', { params }),
  getById: (id) => api.get(`/listings/${id}`),
  getMine: () => api.get('/listings/my'),
  getFavourites: () => api.get('/listings/favourites'),
  create: (payload) => api.post('/listings', payload),
  update: (id, payload) => api.put(`/listings/${id}`, payload),
  remove: (id) => api.delete(`/listings/${id}`),
  toggleFavourite: (id) => api.post(`/listings/${id}/favourite`),
};

export const bookingsApi = {
  create: (payload) => api.post('/bookings', payload),
  getMine: () => api.get('/bookings/my'),
  updateStatus: (id, payload) => api.patch(`/bookings/${id}/status`, payload),
};

export const paymentsApi = {
  initiate: (payload) => api.post('/payments/initiate', payload),
  getMine: () => api.get('/payments/my'),
  getStatus: (paymentId) => api.get(`/payments/status/${paymentId}`),
};

export const usersApi = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (payload) => api.patch('/users/profile', payload),
  changePassword: (payload) => api.patch('/users/change-password', payload),
  getNotifications: (params = {}) => api.get('/users/notifications', { params }),
  markAllNotificationsRead: () => api.patch('/users/notifications/read-all'),
  markNotificationRead: (id) => api.patch(`/users/notifications/${id}/read`),
  deleteNotification: (id) => api.delete(`/users/notifications/${id}`),
  getAlerts: () => api.get('/users/search-alerts'),
  createAlert: (payload) => api.post('/users/search-alerts', payload),
  deleteAlert: (id) => api.delete(`/users/search-alerts/${id}`),
  getDashboardStats: () => api.get('/users/dashboard-stats'),
};

export const uploadApi = {
  uploadImages: (listingId, formData, onUploadProgress) =>
    api.post(`/upload/listing/${listingId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
      timeout: 120000,
    }),
  deleteImage: (imageId) => api.delete(`/upload/image/${imageId}`),
};

export const adminApi = {
  getStats: () => api.get('/admin/stats'),
  getListings: (params = {}) => api.get('/admin/listings', { params }),
  approve: (id) => api.patch(`/admin/listings/${id}/approve`),
  suspend: (id) => api.patch(`/admin/listings/${id}/suspend`),
  getUsers: () => api.get('/admin/users'),
  toggleUser: (id) => api.patch(`/admin/users/${id}/toggle`),
};

export default api;
