import { createContext, useContext, useSyncExternalStore } from 'react';
import * as SecureStore from 'expo-secure-store';
import { Platform, useColorScheme, type TextStyle, type ViewStyle } from 'react-native';
import type { VerticalConfig } from './verticals';

/** The customer's appearance choice; 'system' follows the phone. Saved on the device; light until they choose. */
export type ThemeMode = 'system' | 'light' | 'dark';
const modeKey = 'blade.theme';
let mode: ThemeMode = 'light';
let modeTouched = false;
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
    if (!modeTouched && (saved === 'system' || saved === 'light' || saved === 'dark')) publish(saved);
  } catch { /* Keep the light appearance. */ }
}
export function setThemeMode(next: ThemeMode) {
  modeTouched = true;
  publish(next);
  if (Platform.OS === 'web') {
    try {
      localStorage.setItem(modeKey, next);
    } catch { /* Keep the selected appearance for this session. */ }
    return;
  }
  void SecureStore.setItemAsync(modeKey, next).catch(() => undefined);
}

// Words, buttons and surfaces are black and white, like the Razorbill website. Colour comes from the 3D objects,
// each business's `accent` and `tint`, and the status fills. `tile`/`chip` is the one soft grey, for quiet buttons.
// Surfaces are separated by a hairline and spacing: no shadows, no gradients.
const light = { dark: false, page: '#ffffff', paper: '#ffffff', tile: '#f5f5f5', chip: '#f5f5f5', chipInk: '#0a0a0a', ink: '#0a0a0a', muted: '#5f5f5f', subtle: '#6b6b6b', line: '#e4e4e4', focus: '#0a0a0a', cta: '#0a0a0a', ctaInk: '#ffffff', success: '#137a50', danger: '#c93a22' };
const dark = { dark: true, page: '#0a0a0a', paper: '#0a0a0a', tile: '#1a1a1a', chip: '#1a1a1a', chipInk: '#ffffff', ink: '#ffffff', muted: '#a8a8a8', subtle: '#9a9a9a', line: '#2a2a2a', focus: '#ffffff', cta: '#ffffff', ctaInk: '#0a0a0a', success: '#55c48d', danger: '#ff8a70' };
export const white = '#ffffff';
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
    /** The business's colour; warm orange where there is no business yet. */
    accent: (design?.accent ?? ['#b8431a', '#ff9a70'])[base.dark ? 1 : 0],
    tint: (design?.tint ?? ['#ffe3d6', '#3a1f14'])[base.dark ? 1 : 0],
    cardRadius: design?.radius ?? radius,
    buttonRadius: design?.buttonRadius ?? 26,
    display: design?.display,
    heading: { ...type.heading, ...design?.heading } as TextStyle,
    bodySize: design?.bodySize ?? 16,
    // On dark pages a black primary would vanish, so it becomes the page ink.
    primary: base.ink,
    onBand,
    /** 1px hairline, no shadow. */
    edge: { borderWidth: 1, borderColor: base.line } as ViewStyle,
  };
  if (!onBand || !design) return theme;
  return { ...theme, edge: {} as ViewStyle, ink: design.bandInk, muted: design.bandInk + 'd9', subtle: design.bandInk + 'b3', line: design.bandInk + '2e', paper: design.band, tile: design.bandInk + '1f' };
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
export const radius = 20;
// No shadows anywhere: white surfaces are separated by a pale-grey hairline and spacing.
export const shadow = {} as const;
export const type = {
  title: { fontSize: 38, lineHeight: 41, fontWeight: '400', letterSpacing: -1.1 },
  brand: { fontSize: 22, lineHeight: 28, fontWeight: '500', letterSpacing: -0.4 },
  heading: { fontSize: 22, lineHeight: 28, fontWeight: '500', letterSpacing: -0.4 },
  text: { fontSize: 16, lineHeight: 24 },
  label: { fontSize: 14, lineHeight: 19, fontWeight: '500' },
  caption: { fontSize: 13, lineHeight: 17 },
  mono: { fontVariant: ['tabular-nums'] as ['tabular-nums'] },
} as const;
