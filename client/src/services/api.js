import axios from 'axios';

const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Interceptor to inject JWT token in request headers
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor to handle responses and 401 unauthorized errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // If we are not on the login page, redirect to login
      if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register')) {
        window.location.href = '/login?expired=true';
      }
    }
    return Promise.reject(error);
  }
);

// API Endpoints
export const authAPI = {
  register: (userData) => api.post('/auth/register', userData),
  login: (credentials) => api.post('/auth/login', credentials),
  getMe: () => api.get('/auth/me')
};

export const stocksAPI = {
  getAll: (search = '', sector = '') => {
    let url = '/stocks';
    const params = [];
    if (search) params.push(`search=${encodeURIComponent(search)}`);
    if (sector) params.push(`sector=${encodeURIComponent(sector)}`);
    if (params.length) url += `?${params.join('&')}`;
    return api.get(url);
  },
  getBySymbol: (symbol) => api.get(`/stocks/${symbol}`),
  create: (stockData) => api.post('/stocks', stockData),
  update: (id, stockData) => api.put(`/stocks/${id}`, stockData),
  delete: (id) => api.delete(`/stocks/${id}`)
};

export const tradeAPI = {
  buy: (symbol, quantity) => api.post('/trade/buy', { symbol, quantity }),
  sell: (symbol, quantity) => api.post('/trade/sell', { symbol, quantity })
};

export const portfolioAPI = {
  get: () => api.get('/portfolio')
};

export const transactionsAPI = {
  getUserHistory: () => api.get('/transactions')
};

export const adminAPI = {
  getUsers: () => api.get('/admin/users'),
  toggleUserStatus: (id) => api.patch(`/admin/users/${id}`),
  getTransactions: () => api.get('/admin/transactions'),
  updateTransactionStatus: (id, status) => api.patch(`/admin/transactions/${id}`, { status })
};

export default api;
