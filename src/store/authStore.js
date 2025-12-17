import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Auth Store using Zustand
 * Manages authentication state and user information
 */
export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,

      setAuth: (user, token) => {
        if (token) {
          localStorage.setItem('authToken', token);
        }
        set({
          user,
          token,
          isAuthenticated: !!user && !!token,
        });
      },

      logout: () => {
        // Clear auth token from localStorage
        localStorage.removeItem('authToken');
        
        // Clear auth state
        set({
          user: null,
          token: null,
          isAuthenticated: false,
        });

        // Note: Cart clearing and SWR cache clearing should be handled
        // in the component that calls logout to avoid circular dependencies
      },

      updateUser: (userData) => {
        set((state) => ({
          user: { ...state.user, ...userData },
        }));
      },

      // Role-based access control helpers
      hasRole: (role) => {
        const state = get();
        return state.user?.role === role;
      },

      isAdmin: () => {
        const state = get();
        return state.user?.role === 'admin';
      },

      isCustomer: () => {
        const state = get();
        return state.user?.role === 'customer' || !state.user?.role;
      },

      // Get user role (defaults to 'customer' if not set)
      getUserRole: () => {
        const state = get();
        return state.user?.role || 'customer';
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

