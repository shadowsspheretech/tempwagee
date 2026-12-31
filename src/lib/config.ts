import { Platform } from 'react-native';
import Constants from 'expo-constants';

const PORT = 4000;

/**
 * Where the API lives.
 *
 * - Set EXPO_PUBLIC_API_URL to point at a deployed server.
 * - On a phone, the host is taken from the Expo dev server so the device
 *   reaches your machine over the LAN rather than its own localhost.
 */
function resolveBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');

  if (Platform.OS === 'web') return `http://localhost:${PORT}`;

  const hostUri =
    Constants.expoConfig?.hostUri ??
    (Constants.expoGoConfig as { debuggerHost?: string } | undefined)?.debuggerHost;

  const lanHost = hostUri?.split(':')[0];
  if (lanHost) return `http://${lanHost}:${PORT}`;

  // Android emulators reach the host machine on 10.0.2.2.
  return Platform.OS === 'android'
    ? `http://10.0.2.2:${PORT}`
    : `http://localhost:${PORT}`;
}

export const API_BASE_URL = resolveBaseUrl();
export const API_URL = `${API_BASE_URL}/api`;
