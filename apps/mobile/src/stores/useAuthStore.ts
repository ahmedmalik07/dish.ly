import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AuthState {
  token: string | null;
  user: any | null;
  restaurant: any | null;
  isLoading: boolean;
  setAuth: (token: string, user: any, restaurant: any) => void;
  logout: () => void;
  loadFromStorage: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  restaurant: null,
  isLoading: true,

  setAuth: async (token, user, restaurant) => {
    await AsyncStorage.setItem('dishly_token', token);
    await AsyncStorage.setItem('dishly_user', JSON.stringify(user));
    await AsyncStorage.setItem('dishly_restaurant', JSON.stringify(restaurant));
    set({ token, user, restaurant, isLoading: false });
  },

  logout: async () => {
    await AsyncStorage.multiRemove(['dishly_token', 'dishly_user', 'dishly_restaurant', 'dishly_refresh_token']);
    set({ token: null, user: null, restaurant: null });
  },

  loadFromStorage: async () => {
    try {
      const pairs = await AsyncStorage.multiGet([
        'dishly_token',
        'dishly_user',
        'dishly_restaurant',
      ]);
      const token = pairs[0][1];
      const userStr = pairs[1][1];
      const restaurantStr = pairs[2][1];
      set({
        token,
        user: userStr ? JSON.parse(userStr) : null,
        restaurant: restaurantStr ? JSON.parse(restaurantStr) : null,
        isLoading: false,
      });
    } catch {
      set({ isLoading: false });
    }
  },
}));
