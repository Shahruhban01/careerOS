import { create } from 'zustand';
import client from './client.js';

export const useAuthStore = create((set, get) => ({
  user: null,
  accessToken: localStorage.getItem('accessToken') || null,
  refreshToken: localStorage.getItem('refreshToken') || null,
  isAuthenticated: !!localStorage.getItem('accessToken'),
  isLoading: false,

  setAuth: (user, accessToken, refreshToken) => {
    if (accessToken) localStorage.setItem('accessToken', accessToken);
    if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
    set({ user, accessToken, refreshToken, isAuthenticated: !!accessToken });
  },

  setUser: (user) => set({ user }),

  clearAuth: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    set({ user: null, accessToken: null, refreshToken: null, isAuthenticated: false });
  },

  setLoading: (isLoading) => set({ isLoading }),

  registerUser: async (email, password) => {
    set({ isLoading: true });
    try {
      const response = await client.post('/auth/register', { email, password });
      const { user, accessToken, refreshToken } = response.data;
      get().setAuth(user, accessToken, refreshToken);
      return response.data;
    } finally {
      set({ isLoading: false });
    }
  },

  loginWithPasswordUser: async (email, password) => {
    set({ isLoading: true });
    try {
      const response = await client.post('/auth/login', { email, password });
      const { user, accessToken, refreshToken } = response.data;
      get().setAuth(user, accessToken, refreshToken);
      return response.data;
    } finally {
      set({ isLoading: false });
    }
  },

  forgotPasswordUser: async (email) => {
    set({ isLoading: true });
    try {
      const response = await client.post('/auth/forgot-password', { email });
      return response.data;
    } finally {
      set({ isLoading: false });
    }
  },

  resetPasswordUser: async (token, password) => {
    set({ isLoading: true });
    try {
      const response = await client.post('/auth/reset-password', { token, password });
      const { user, accessToken, refreshToken } = response.data;
      get().setAuth(user, accessToken, refreshToken);
      return response.data;
    } finally {
      set({ isLoading: false });
    }
  },

  googleLoginUser: async (credential) => {
    set({ isLoading: true });
    try {
      const response = await client.post('/auth/google-login', { credential });
      const { user, accessToken, refreshToken } = response.data;
      get().setAuth(user, accessToken, refreshToken);
      return response.data;
    } finally {
      set({ isLoading: false });
    }
  },

  fetchMe: async () => {
    try {
      const response = await client.get('/auth/me');
      set({ user: response.data.user });
      return response.data;
    } catch (error) {
      get().clearAuth();
      throw error;
    }
  }
}));
