import Constants from 'expo-constants';
import { Platform } from 'react-native';

const DEFAULT_ORIGIN = 'http://localhost:3000';
const LABEL = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i;

function isIpv4(host: string): boolean {
  const parts = host.split('.');
  return parts.length === 4 && host !== '0.0.0.0' && parts.every((p) => /^(0|[1-9]\d{0,2})$/.test(p) && Number(p) <= 255);
}

function isLocalHost(host: string): boolean {
  const lower = host.toLowerCase();
  if (!lower || lower === 'localhost' || /^\d+$/.test(lower)) return false;
  const labels = lower.split('.');
  return labels.length === 1 ? LABEL.test(labels[0]) : labels[labels.length - 1] === 'local' && labels.every((l) => LABEL.test(l));
}

// On a phone in Expo Go, localhost is the device itself; derive the Metro host on port 3000.
export function resolveOrigin(...configured: (string | undefined)[]): string {
  for (const value of configured) {
    const cleaned = value?.trim().replace(/\/+$/, '');
    if (cleaned) return cleaned;
  }
  if (!__DEV__ || (Platform.OS !== 'ios' && Platform.OS !== 'android')) return DEFAULT_ORIGIN;
  const raw = Constants.expoConfig?.hostUri?.trim();
  if (!raw) return DEFAULT_ORIGIN;
  const host = raw.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').split(/[/?#]/, 1)[0].replace(/:\d+$/, '');
  return isIpv4(host) || isLocalHost(host) ? `http://${host}:3000` : DEFAULT_ORIGIN;
}
