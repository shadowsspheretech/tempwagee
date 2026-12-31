import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * AsyncStorage works on native and falls back to localStorage on web,
 * so the session token survives a reload on every platform.
 */
export const storage = {
  async get(key: string): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async set(key: string, value: string): Promise<void> {
    try {
      await AsyncStorage.setItem(key, value);
    } catch {
      /* storage is a convenience; never break the app over it */
    }
  },
  async remove(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  },
};

export const TOKEN_KEY = 'tempwage.token';
