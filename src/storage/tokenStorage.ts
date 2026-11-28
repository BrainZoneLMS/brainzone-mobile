import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { AuthTokens, UserProfile } from '../types/auth';

const ACCESS_TOKEN_KEY = 'brainzone_access_token';
const REFRESH_TOKEN_KEY = 'brainzone_refresh_token';
const USER_PROFILE_KEY = 'brainzone_user_profile';

async function setSecureItem(key: string, value: string): Promise<void> {
  if (Platform.OS !== 'web') {
    const available = await SecureStore.isAvailableAsync();
    if (available) {
      await SecureStore.setItemAsync(key, value);
      return;
    }
  }
  await AsyncStorage.setItem(key, value);
}

async function getSecureItem(key: string): Promise<string | null> {
  if (Platform.OS !== 'web') {
    const available = await SecureStore.isAvailableAsync();
    if (available) {
      return SecureStore.getItemAsync(key);
    }
  }
  return AsyncStorage.getItem(key);
}

async function deleteSecureItem(key: string): Promise<void> {
  if (Platform.OS !== 'web') {
    const available = await SecureStore.isAvailableAsync();
    if (available) {
      await SecureStore.deleteItemAsync(key);
      return;
    }
  }
  await AsyncStorage.removeItem(key);
}

export const tokenStorage = {
  async saveTokens(tokens: AuthTokens): Promise<void> {
    await Promise.all([
      setSecureItem(ACCESS_TOKEN_KEY, tokens.accessToken),
      setSecureItem(REFRESH_TOKEN_KEY, tokens.refreshToken),
    ]);
  },

  async getAccessToken(): Promise<string | null> {
    return getSecureItem(ACCESS_TOKEN_KEY);
  },

  async getRefreshToken(): Promise<string | null> {
    return getSecureItem(REFRESH_TOKEN_KEY);
  },

  async saveUser(user: UserProfile): Promise<void> {
    await AsyncStorage.setItem(USER_PROFILE_KEY, JSON.stringify(user));
  },

  async getUser(): Promise<UserProfile | null> {
    const raw = await AsyncStorage.getItem(USER_PROFILE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UserProfile;
    } catch {
      return null;
    }
  },

  async clearSession(): Promise<void> {
    await Promise.all([
      deleteSecureItem(ACCESS_TOKEN_KEY),
      deleteSecureItem(REFRESH_TOKEN_KEY),
      AsyncStorage.removeItem(USER_PROFILE_KEY),
    ]);
  },
};
