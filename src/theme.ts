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
const balanceKey = 'blade.hideBalances';
let balanceHidden = false;
let balanceTouched = false;
const balanceListeners = new Set<() => void>();
const publishBalance = (next: boolean) => { balanceHidden = next; balanceListeners.forEach(l => l()); };
const subscribeBalance = (l: () => void) => { balanceListeners.add(l); return () => { balanceListeners.delete(l); }; };
export const useBalanceHidden = () => useSyncExternalStore(subscribeBalance, () => balanceHidden, () => balanceHidden);
export const hiddenFigure = '••••';
export async function restoreBalanceHidden() {
  try {
    const saved = Platform.OS === 'web' ? localStorage.getItem(balanceKey) : await SecureStore.getItemAsync(balanceKey);
    if (!balanceTouched && saved === '1') publishBalance(true);
  } catch { /* Keep balances visible. */ }
}
export function setBalanceHidden(next: boolean) {
  balanceTouched = true;
  publishBalance(next);
  if (Platform.OS === 'web') {
    try {
      if (!next) localStorage.removeItem(balanceKey);
      else localStorage.setItem(balanceKey, '1');
    } catch { /* Keep the choice for this session. */ }
    return;
  }
  const write = !next ? SecureStore.deleteItemAsync(balanceKey) : SecureStore.setItemAsync(balanceKey, '1');
  void write.catch(() => undefined);
}

export async function restoreThemeMode() {
  void restoreBalanceHidden();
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

// Pale page, white cards, navy ink, Blade blue primary actions, flat 1px-bordered surfaces in both modes.
// `chip`/`chipInk` is the pale-blue icon square (deep blue tint with pale ink in dark mode).
const light = { dark: false, page: '#f7f9fc', paper: '#ffffff', tile: '#eef4fe', chip: '#e3edfd', chipInk: '#1d4ed8', ink: '#0b1e4b', muted: '#46597e', subtle: '#5b6e94', line: '#d9e2f0', focus: '#1d4ed8', cta: '#1d4ed8', ctaInk: '#ffffff', success: '#146c3a', danger: '#c2255c' };
const dark = { dark: true, page: '#161616', paper: '#1c1c1c', tile: '#272727', chip: '#1e2c47', chipInk: '#a9c6f5', ink: '#ededed', muted: '#b8b8b8', subtle: '#a3a3a3', line: '#303030', focus: '#ffffff', cta: '#ededed', ctaInk: '#161616', success: '#4cc27f', danger: '#ff6b9a' };
export const white = light.paper;
/** White fill used for the selected segment/chip on dark business screens, with navy ink. */
export const labelledTabColors = { fill: white, ink: '#0b1e4b', inactive: white };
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
    ...design?.palette?.[base.dark ? 'dark' : 'light'],
    /** Business screens: sheets use the page colour. Cards are flat fills with a 1px edge in both modes. */
    flat: !!design,
    page: design ? base.dark ? design.darkPage : design.page : base.page,
    paper: design ? base.dark ? design.darkSurface : design.surface : base.paper,
    cardRadius: design?.radius ?? radius,
    buttonRadius: design?.buttonRadius ?? 12,
    display: design?.display,
    heading: { ...type.heading, ...design?.heading } as TextStyle,
    bodySize: design?.bodySize ?? 16,
    // On dark pages a black primary would vanish, so it becomes the page ink.
    primary: design && !(base.dark && isDark(design.primary)) ? design.primary : base.dark ? base.ink : '#1d4ed8',
    onBand,
    /** Flat surfaces are separated by a 1px line only, in both modes. */
    edge: { borderWidth: 1, borderColor: design?.palette?.[base.dark ? 'dark' : 'light']?.line ?? base.line } as ViewStyle,
  };
  if (!onBand || !design) return theme;
  return { ...theme, edge: { borderWidth: 1, borderColor: design.bandInk + '33' } as ViewStyle, ink: design.bandInk, muted: design.bandInk + 'd9', subtle: design.bandInk + 'b3', line: design.bandInk + '2e', paper: design.band, tile: design.bandInk + '1f' };
}
/** Readable text colour on a filled background. */
export function inkOn(fill: string) {
  const luminance = relativeLuminance(fill);
  const whiteContrast = 1.05 / (luminance + 0.05);
  const darkContrast = (Math.max(luminance, darkInkLuminance) + 0.05) / (Math.min(luminance, darkInkLuminance) + 0.05);
  return whiteContrast >= darkContrast ? '#ffffff' : darkInk;
}

function linearChannel(byte: number) {
  const srgb = byte / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex: string) {
  const rgb = hex.length === 4 ? hex.slice(1).replace(/./g, '$&$&') : hex.slice(1, 7);
  const n = parseInt(rgb, 16);
  return 0.2126 * linearChannel(n >> 16) + 0.7152 * linearChannel((n >> 8) & 255) + 0.0722 * linearChannel(n & 255);
}

const darkInk = '#0b0b0c';
const darkInkLuminance = relativeLuminance(darkInk);

export function isDark(hex: string) {
  const n = parseInt(hex.slice(1, 7), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 140;
}
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, section: 48 };
export const size = { control: 48, mark: 36, form: 440, page: 680 };
export const radius = 14;
// No shadows anywhere: surfaces are separated by a 1px line only.
export const shadow = {} as const;
export const type = {
  title: { fontSize: 34, lineHeight: 40, fontWeight: '600', letterSpacing: -0.8 },
  brand: { fontSize: 28, lineHeight: 36, fontWeight: '600', letterSpacing: -0.6 },
  heading: { fontSize: 22, lineHeight: 28, fontWeight: '600', letterSpacing: -0.3 },
  text: { fontSize: 16, lineHeight: 24 },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  caption: { fontSize: 12, lineHeight: 16 },
  mono: { fontVariant: ['tabular-nums'] as ['tabular-nums'] },
} as const;
