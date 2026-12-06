import Constants from 'expo-constants';
import { Platform } from 'react-native';

const DEFAULT_ORIGIN = 'http://localhost:3000';
const LABEL = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i;
const LOCAL_TLDS = new Set(['local', 'lan', 'internal']);

function isIpv4(host: string): boolean {
  const parts = host.split('.');
  return (
    parts.length === 4 &&
    host !== '0.0.0.0' &&
    parts[0] !== '127' &&
    parts.every((p) => /^(0|[1-9]\d{0,2})$/.test(p) && Number(p) <= 255)
  );
}

function isLocalHost(host: string): boolean {
  const lower = host.toLowerCase().replace(/\.$/, '');
  if (!lower || lower === 'localhost' || /^\d+$/.test(lower)) return false;
  const labels = lower.split('.');
  if (!labels.every((l) => LABEL.test(l))) return false;
  if (labels.length === 1) return true;
  const last = labels[labels.length - 1];
  return LOCAL_TLDS.has(last) || (labels[labels.length - 2] === 'home' && last === 'arpa');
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
  if (isIpv4(host)) return `http://${host}:3000`;
  return isLocalHost(host) ? `http://${host.replace(/\.$/, '')}:3000` : DEFAULT_ORIGIN;
}
