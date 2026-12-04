import { create } from 'zustand';
import { fetchCurrentUser, logoutUser, startGoogleLogin } from '../api/auth';

export const useAuthStore = create((set, get) => ({
  user: null,
  isLoading: false,
  isInitialized: false,
  error: null,

  initAuth: async () => {
    if (get().isInitialized) return;
    set({ isLoading: true, error: null });
    try {
      const user = await fetchCurrentUser();
      set({ user, isLoading: false, isInitialized: true });
    } catch {
      set({ user: null, isLoading: false, isInitialized: true });
    }
  },

  loginWithGoogle: async () => {
    set({ isLoading: true, error: null });
    try {
      const { url } = await startGoogleLogin();
      window.location.href = url;
    } catch (err) {
      set({
        isLoading: false,
        error: err.friendlyMessage || 'Unable to start Google login',
      });
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await logoutUser();
    } finally {
      set({ user: null, isLoading: false, error: null });
    }
  },

  clearError: () => set({ error: null }),

  setUser: (user) => set({ user }),
}));
