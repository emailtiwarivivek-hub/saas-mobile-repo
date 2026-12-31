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

// The whole palette lives here. Light: indigo header, blue buttons, links and selection, off-white page, white cards, near-black text.
// Dark: near-black page, dark cards, the same blue buttons, and the header a step deeper. `soft`/`softLine` is the pale highlighted tile.
// `tile`/`chip` is the quiet fill that sits on a card; `accent` marks what is selected or open.
const light = { dark: false, page: '#f6f6f9', paper: '#ffffff', tile: '#ededf2', chip: '#ededf2', chipInk: '#17171c', ink: '#17171c', muted: '#5c5c68', subtle: '#666672', line: '#e3e3ea', focus: '#2563eb', cta: '#2563eb', ctaInk: '#ffffff', primary: '#2563eb', accent: '#2563eb', accentInk: '#ffffff', soft: '#e8f0ff', softLine: '#c0d5fd', header: '#5354e0', headerMuted: '#e9e9ff', success: '#15803d', danger: '#c93a22' };
const dark = { dark: true, page: '#0f0f14', paper: '#1c1c24', tile: '#2a2a35', chip: '#2a2a35', chipInk: '#ffffff', ink: '#ffffff', muted: '#b8b8c6', subtle: '#a9a9b8', line: '#383845', focus: '#7fb0ff', cta: '#2563eb', ctaInk: '#ffffff', primary: '#7fb0ff', accent: '#7fb0ff', accentInk: '#17171c', soft: '#1d2c4d', softLine: '#345086', header: '#4041b8', headerMuted: '#e0e0fb', success: '#55c48d', danger: '#ff8a70' };
export const BusinessStyle = createContext<VerticalConfig | null>(null);
/** True inside a business's dark focal band: text and lines switch to the band's ink. */
export const OnBand = createContext(false);
type Base = typeof light;
/** One theme object per look, so the many parts that read it don't each build their own. */
const themes = new WeakMap<Base, Map<VerticalConfig | null, { page: Theme; band: Theme }>>();
type Theme = ReturnType<typeof buildTheme>;
export function useTheme() {
  const system = useColorScheme();
  const chosen = useThemeMode();
  const base = (chosen === 'system' ? system : chosen) === 'dark' ? dark : light;
  const design = useContext(BusinessStyle);
  const onBand = useContext(OnBand);
  let byDesign = themes.get(base);
  if (!byDesign) themes.set(base, byDesign = new Map());
  let pair = byDesign.get(design);
  if (!pair) byDesign.set(design, pair = { page: buildTheme(base, design, false), band: buildTheme(base, design, true) });
  return onBand ? pair.band : pair.page;
}
function buildTheme(base: Base, design: VerticalConfig | null, onBand: boolean) {
  const theme = {
    ...base,
    /** Business screens: sheets use the page colour. Cards are flat fills with a 1px edge in both modes. */
    flat: !!design,
    cardRadius: design?.radius ?? radius,
    buttonRadius: design?.buttonRadius ?? 12,
    display: design?.display,
    heading: { ...type.heading, ...design?.heading } as TextStyle,
    bodySize: design?.bodySize ?? 16,
    onBand,
    /** 1px hairline, no shadow: pale grey in light, dark grey in dark. */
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

const darkInk = '#111111';
const darkInkLuminance = relativeLuminance(darkInk);

export function isDark(hex: string) {
  const n = parseInt(hex.slice(1, 7), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) < 140;
}
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, section: 48 };
export const size = { control: 48, mark: 36, form: 440, page: 680 };
export const radius = 17;
// No shadows anywhere: white surfaces are separated by a pale-grey hairline and spacing.
export const shadow = {} as const;
export const type = {
  title: { fontSize: 34, lineHeight: 40, fontWeight: '700', letterSpacing: -0.8 },
  brand: { fontSize: 28, lineHeight: 36, fontWeight: '700', letterSpacing: -0.6 },
  heading: { fontSize: 21, lineHeight: 27, fontWeight: '700', letterSpacing: -0.3 },
  text: { fontSize: 16, lineHeight: 24 },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  caption: { fontSize: 12, lineHeight: 16 },
  mono: { fontVariant: ['tabular-nums'] as ['tabular-nums'] },
} as const;
