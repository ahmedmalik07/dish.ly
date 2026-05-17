import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Use environment-aware base URL
// In Expo dev, localhost won't work on physical devices.
// The dev should set API_BASE_URL in their environment, or we fall back to localhost.
const BASE_URL = process.env.API_BASE_URL || 'http://localhost:3000/api';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach auth token to every request
api.interceptors.request.use(async (config) => {
  try {
    const token = await AsyncStorage.getItem('dishly_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // ignore storage errors
  }
  return config;
});

// Handle 401 by clearing token
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (err.response?.status === 401) {
      await AsyncStorage.multiRemove(['dishly_token', 'dishly_refresh_token', 'dishly_user', 'dishly_restaurant']);
    }
    return Promise.reject(err);
  }
);

export async function setAuthTokens(accessToken: string, refreshToken?: string) {
  await AsyncStorage.setItem('dishly_token', accessToken);
  if (refreshToken) {
    await AsyncStorage.setItem('dishly_refresh_token', refreshToken);
  }
}

export async function clearAuthTokens() {
  await AsyncStorage.multiRemove(['dishly_token', 'dishly_refresh_token', 'dishly_user', 'dishly_restaurant']);
}

export async function getAuthToken() {
  return AsyncStorage.getItem('dishly_token');
}

export default api;
