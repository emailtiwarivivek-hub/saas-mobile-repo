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

// In development, use the machine Expo runs on (port 3000), so no address has to be set and changing Wi-Fi needs no edit.
export function resolveOrigin(...configured: (string | undefined)[]): string {
  for (const value of configured) {
    const cleaned = value?.trim().replace(/\/+$/, '');
    // Sign-in tokens go to this address, so an installed app never uses one without encryption.
    if (cleaned && (__DEV__ || /^https:\/\//i.test(cleaned))) return cleaned;
  }
  if (!__DEV__) return DEFAULT_ORIGIN;
  // In a browser the server is on the machine the page came from, whatever Wi-Fi that is.
  if (Platform.OS === 'web') return typeof location === 'undefined' ? DEFAULT_ORIGIN : `http://${location.hostname}:3000`;
  const raw = Constants.expoConfig?.hostUri?.trim();
  if (!raw) return DEFAULT_ORIGIN;
  const host = raw.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').split(/[/?#]/, 1)[0].replace(/:\d+$/, '');
  if (isIpv4(host)) return `http://${host}:3000`;
  return isLocalHost(host) ? `http://${host.replace(/\.$/, '')}:3000` : DEFAULT_ORIGIN;
}
