import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const DEVICE_ID_KEY = 'brainzone_device_id';

function generateDeviceId(): string {
  const randomPart = Math.random().toString(36).slice(2, 10);
  const timePart = Date.now().toString(36);
  return `mob-${Platform.OS}-${timePart}-${randomPart}`;
}

export const deviceStorage = {
  async getOrCreateDeviceId(): Promise<string> {
    if (Platform.OS !== 'web' && (await SecureStore.isAvailableAsync())) {
      const existing = await SecureStore.getItemAsync(DEVICE_ID_KEY);
      if (existing) return existing;
      const created = generateDeviceId();
      await SecureStore.setItemAsync(DEVICE_ID_KEY, created);
      return created;
    }

    const existing = await AsyncStorage.getItem(DEVICE_ID_KEY);
    if (existing) return existing;
    const created = generateDeviceId();
    await AsyncStorage.setItem(DEVICE_ID_KEY, created);
    return created;
  },
};
