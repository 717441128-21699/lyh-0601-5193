import { create } from 'zustand';
import type { User } from '@shared/types';
import { authApi } from '@/services/api';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<boolean>;
}

const getStoredToken = (): string | null => {
  try {
    return localStorage.getItem('auth_token');
  } catch {
    return null;
  }
};

const getStoredUser = (): User | null => {
  try {
    const stored = localStorage.getItem('auth_user');
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
};

const setStoredAuth = (token: string | null, user: User | null) => {
  try {
    if (token) {
      localStorage.setItem('auth_token', token);
    } else {
      localStorage.removeItem('auth_token');
    }
    if (user) {
      localStorage.setItem('auth_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('auth_user');
    }
  } catch {
  }
};

export const useAuthStore = create<AuthState>((set, get) => ({
  user: getStoredUser(),
  token: getStoredToken(),
  isAuthenticated: !!getStoredToken(),
  loading: false,

  login: async (username: string, password: string) => {
    set({ loading: true });
    try {
      const response = await authApi.login({ username, password });
      console.log('Login response:', response);
      if (response.success && response.data) {
        const { token, user } = response.data;
        setStoredAuth(token, user as User);
        set({
          user: user as User,
          token,
          isAuthenticated: true,
          loading: false,
        });
        return true;
      }
      set({ loading: false });
      return false;
    } catch (error) {
      console.error('Login error:', error);
      set({ loading: false });
      return false;
    }
  },

  logout: async () => {
    const { token } = get();
    try {
      if (token) {
        await authApi.logout(token);
      }
    } catch {
    } finally {
      setStoredAuth(null, null);
      set({
        user: null,
        token: null,
        isAuthenticated: false,
      });
    }
  },

  checkAuth: async () => {
    const { token, isAuthenticated } = get();
    if (!token) {
      set({ isAuthenticated: false, user: null });
      return false;
    }
    if (isAuthenticated) {
      return true;
    }
    try {
      const response = await authApi.getMe(token);
      if (response.success && response.data) {
        setStoredAuth(token, response.data as User);
        set({
          user: response.data as User,
          isAuthenticated: true,
        });
        return true;
      }
      setStoredAuth(null, null);
      set({ isAuthenticated: false, user: null, token: null });
      return false;
    } catch {
      setStoredAuth(null, null);
      set({ isAuthenticated: false, user: null, token: null });
      return false;
    }
  },
}));
