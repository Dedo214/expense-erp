import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && error.response?.data?.code === 'TOKEN_EXPIRED' && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const refreshToken = localStorage.getItem('refresh_token');
        if (!refreshToken) throw new Error('No refresh token');
        const response = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken });
        const { token, refreshToken: newRefresh } = response.data;
        localStorage.setItem('auth_token', token);
        localStorage.setItem('refresh_token', newRefresh);
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return api(originalRequest);
      } catch {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
        window.location.href = '/login';
        return Promise.reject(error);
      }
    }
    return Promise.reject(error);
  }
);

export const setupAPI = {
  status: () => api.get('/setup/status'),
  initialize: (data) => api.post('/setup/initialize', data),
  diagnose: () => api.get('/setup/diagnose'),
};

export const authAPI = {
  login: (data) => api.post('/auth/login', data),
  refresh: (data) => api.post('/auth/refresh', data),
  logout: () => api.post('/auth/logout'),
  getProfile: () => api.get('/auth/profile'),
  changePassword: (data) => api.put('/auth/change-password', data),
  register: (data) => api.post('/auth/register', data),
  forgotPassword: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  updateProfile: (data) => api.put('/auth/profile', data),
  checkSession: () => api.get('/auth/check-session'),
};

export const expensesAPI = {
  list: (params) => api.get('/expenses', { params }),
  getById: (id) => api.get(`/expenses/${id}`),
  create: (data) => api.post('/expenses', data),
  update: (id, data) => api.put(`/expenses/${id}`, data),
  approve: (id, comment) => api.put(`/expenses/${id}/approve`, { comment }),
  reject: (id, reason) => api.put(`/expenses/${id}/reject`, { reason }),
  delete: (id) => api.delete(`/expenses/${id}`),
  getStats: (params) => api.get('/expenses/stats', { params }),
  exportPDF: (ids) => api.get('/expenses/export/pdf', { params: { ids }, responseType: 'blob' }),
  exportExcel: (ids) => api.get('/expenses/export/excel', { params: { ids }, responseType: 'blob' }),
};

export const employeesAPI = {
  list: (params) => api.get('/employees', { params }),
  getById: (id) => api.get(`/employees/${id}`),
  create: (data) => api.post('/employees', data),
  update: (id, data) => api.put(`/employees/${id}`, data),
  toggleStatus: (id) => api.patch(`/employees/${id}/toggle-status`),
};

export const projectsAPI = {
  list: (params) => api.get('/projects', { params }),
  getById: (id) => api.get(`/projects/${id}`),
  create: (data) => api.post('/projects', data),
  update: (id, data) => api.put(`/projects/${id}`, data),
};

export const treasuryAPI = {
  getSummary: () => api.get('/treasury/summary'),
  getAccounts: () => api.get('/treasury/accounts'),
  getTransactions: (params) => api.get('/treasury/transactions', { params }),
  createTransaction: (data) => api.post('/treasury/transactions', data),
};

export const settlementsAPI = {
  list: (params) => api.get('/settlements', { params }),
  create: (data) => api.post('/settlements', data),
  approve: (id) => api.put(`/settlements/${id}/approve`),
  exportPDF: (id) => api.get(`/settlements/${id}/pdf`, { responseType: 'blob' }),
};

export const reportsAPI = {
  getDashboard: (params) => api.get('/reports/dashboard', { params }),
  getExpenses: (params) => api.get('/reports/expenses', { params }),
  exportPDF: () => api.get('/reports/export/pdf', { responseType: 'blob' }),
  exportExcel: () => api.get('/reports/export/excel', { responseType: 'blob' }),
};

export const uploadAPI = {
  uploadFile: (formData) => api.post('/upload/file', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  importExcel: (formData) => api.post('/upload/import-excel', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  getFiles: (params) => api.get('/upload/files', { params }),
  download: (id) => api.get(`/upload/download/${id}`, { responseType: 'blob' }),
};

export const usersAPI = {
  list: (params) => api.get('/users', { params }),
  getById: (id) => api.get(`/users/${id}`),
  create: (data) => api.post('/users', data),
  update: (id, data) => api.put(`/users/${id}`, data),
  delete: (id) => api.delete(`/users/${id}`),
  toggleStatus: (id) => api.patch(`/users/${id}/toggle-status`),
  resetPassword: (id, data) => api.post(`/users/${id}/reset-password`, data),
  getRoles: () => api.get('/users/roles'),
  getPermissions: () => api.get('/users/permissions'),
  getRolePermissions: (roleId) => api.get(`/users/roles/${roleId}/permissions`),
  updateRolePermissions: (roleId, data) => api.put(`/users/roles/${roleId}/permissions`, data),
  createRole: (data) => api.post('/users/roles', data),
  getLoginHistory: (id) => api.get(`/users/${id}/login-history`),
  getActivityLog: (id) => api.get(`/users/${id}/activity-log`),
};

export default api;
