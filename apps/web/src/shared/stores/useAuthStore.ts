import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
  token: string | null;
  user: any | null;
  restaurant: any | null;
  setAuth: (token: string, user: any, restaurant: any) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      restaurant: null,
      setAuth: (token, user, restaurant) => set({ token, user, restaurant }),
      logout: () => set({ token: null, user: null, restaurant: null }),
    }),
    { name: 'dishly-auth' }
  )
);
