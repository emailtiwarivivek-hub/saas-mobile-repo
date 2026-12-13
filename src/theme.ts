import { createContext, useContext, useSyncExternalStore } from 'react';
import * as SecureStore from 'expo-secure-store';
import { Platform, useColorScheme, type TextStyle, type ViewStyle } from 'react-native';
import type { VerticalConfig } from './verticals';

/** The customer's appearance choice; 'system' follows the phone. Saved on the device. */
export type ThemeMode = 'system' | 'light' | 'dark';
const modeKey = 'blade.theme';
let mode: ThemeMode = 'system';
const listeners = new Set<() => void>();
const publish = (next: ThemeMode) => { mode = next; listeners.forEach(l => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const useThemeMode = () => useSyncExternalStore(subscribe, () => mode, () => mode);
export async function restoreThemeMode() {
  try {
    const saved = Platform.OS === 'web' ? localStorage.getItem(modeKey) : await SecureStore.getItemAsync(modeKey);
    if (mode === 'system' && (saved === 'light' || saved === 'dark')) publish(saved);
  } catch { /* Keep the system appearance. */ }
}
export function setThemeMode(next: ThemeMode) {
  publish(next);
  if (Platform.OS === 'web') {
    try {
      if (next === 'system') localStorage.removeItem(modeKey);
      else localStorage.setItem(modeKey, next);
    } catch { /* Keep the selected appearance for this session. */ }
    return;
  }
  const write = next === 'system' ? SecureStore.deleteItemAsync(modeKey) : SecureStore.setItemAsync(modeKey, next);
  void write.catch(() => undefined);
}

// Light mode is pure white throughout: surfaces are separated by hairline `line` borders (`edge`) and the soft shadow.
const light = { dark: false, page: '#ffffff', paper: '#ffffff', tile: '#ffffff', ink: '#16181d', muted: '#6b7280', line: '#e5e7eb', focus: '#111214', success: '#1a7f45', danger: '#d6336c' };
const dark = { dark: true, page: '#0e0f11', paper: '#1a1b1e', tile: '#25272b', ink: '#f5f6f7', muted: '#a8adb6', line: '#ffffff1f', focus: '#ffffff', success: '#4cc27f', danger: '#ff6b9a' };
export const BusinessStyle = createContext<VerticalConfig | null>(null);
/** True inside a business's dark focal band: text and lines switch to the band's ink. */
export const OnBand = createContext(false);
export function useTheme() {
  const system = useColorScheme();
  const chosen = useThemeMode();
  const base = (chosen === 'system' ? system : chosen) === 'dark' ? dark : light;
  const design = useContext(BusinessStyle);
  const onBand = useContext(OnBand);
  const theme = {
    ...base,
    page: design ? base.dark ? design.darkPage : design.page : base.page,
    paper: design ? base.dark ? design.darkSurface : design.surface : base.paper,
    cardRadius: design?.radius ?? radius,
    buttonRadius: design?.buttonRadius ?? 999,
    elevation: design?.elevation ?? 'soft',
    display: design?.display,
    heading: { ...type.heading, ...design?.heading } as TextStyle,
    bodySize: design?.bodySize ?? 16,
    // On dark pages a black primary would vanish, so it becomes the page ink.
    primary: design && !(base.dark && isDark(design.primary)) ? design.primary : base.dark ? '#fafafa' : '#0b0b0c',
    onBand,
    /** Light mode only: a hairline border for white fills that used to stand out as grey. */
    edge: (base.dark ? {} : { borderWidth: 1, borderColor: base.line }) as ViewStyle,
  };
  if (!onBand || !design) return theme;
  return { ...theme, edge: {} as ViewStyle, ink: design.bandInk, muted: design.bandInk + 'b8', line: design.bandInk + '2e', paper: design.band, tile: design.bandInk + '1f' };
}
/** Readable text colour on a filled background. */
export const inkOn = (fill: string) => (isDark(fill) ? '#ffffff' : '#0b0b0c');
function isDark(hex: string) {
  const n = parseInt(hex.slice(1, 7), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 140;
}
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, section: 48 };
export const size = { control: 48, mark: 36, form: 440, page: 680 };
export const radius = 20;
export const shadow = { boxShadow: '0px 1px 2px rgba(17,24,39,0.03), 0px 8px 24px rgba(17,24,39,0.06)' } as const;
export const type = {
  title: { fontSize: 34, lineHeight: 40, fontWeight: '600', letterSpacing: -0.8 },
  brand: { fontSize: 28, lineHeight: 36, fontWeight: '600', letterSpacing: -0.6 },
  heading: { fontSize: 22, lineHeight: 28, fontWeight: '600', letterSpacing: -0.3 },
  text: { fontSize: 16, lineHeight: 24 },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  mono: { fontVariant: ['tabular-nums'] as ['tabular-nums'] },
} as const;
