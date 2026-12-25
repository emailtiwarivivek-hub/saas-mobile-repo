import type { TextStyle } from 'react-native';

export type Tab = 'Home' | 'Order' | 'Orders' | 'Classes' | 'Timetable' | 'Fees' | 'Parcels' | 'Profile';
/** The name a customer sees for a tab. */
export const tabLabel = (tab: Tab) => (tab === 'Orders' ? 'History' : tab);
export type Layout = 'food' | 'gym' | 'school' | 'hotel' | 'hospital' | 'logistics' | 'empty';
type Design = {
  name: string;
  /** The business's own colour: [light mode, dark mode]. `accent` is strong enough for small text, `tint` is a soft fill behind it. */
  accent: [string, string];
  tint: [string, string];
  page: string;
  darkPage: string;
  /** Header background in light mode: the pale page itself (dark mode uses darkPage). */
  topBar: string;
  surface: string;
  darkSurface: string;
  /** Card corner radius; nested elements use less. */
  radius: number;
  /** Button radius; chips use 8, pills are only for status badges. */
  buttonRadius: number;
  /** Focal figure type (big numbers and the band headline). */
  display: TextStyle;
  /** Card and section titles. */
  heading: TextStyle;
  bodySize: number;
  /** Fill of the navy focal band (cart bar, band cards, badges), and the white ink on it. */
  band: string;
  bandInk: string;
  /** Primary action colour inside this business. */
  primary: string;
  art: string;
  /** Refresh Home this often (ms) while it is open, for things that change on their own. */
  refreshMs?: number;
  /** Home shows times that move (next class, next dose), so redraw it every minute. */
  liveClock?: boolean;
  /** Neutral colours that differ from the shared ones in theme.ts. */
  palette: Record<'light' | 'dark', Partial<Record<'tile' | 'ink' | 'muted' | 'subtle' | 'line' | 'cta' | 'ctaInk', string>>>;
  hideBalancePreference?: boolean;
};
/** Businesses whose counter staff scan the customer number as a barcode. The others use the QR pass or the number itself. */
const barcodeBusinesses = ['cafeteria', 'restaurant', 'logistics'];
// Every business shares this look (DESIGN.md); each adds its own colours, icon and settings.
// Shared screens read these settings; they never check which business it is.
// Words and buttons are black and white (theme.ts); each business adds one colour of its own below.
const look = {
  page: '#ffffff', darkPage: '#0a0a0a', topBar: '#ffffff', surface: '#ffffff', darkSurface: '#0a0a0a',
  radius: 20, buttonRadius: 26,
  palette: { light: {}, dark: {} },
  display: { fontWeight: '400', letterSpacing: -1 },
  heading: { fontSize: 20, lineHeight: 26, fontWeight: '500', letterSpacing: -0.3 },
  bodySize: 16, primary: '#0a0a0a', band: '#0a0a0a', bandInk: '#ffffff',
} satisfies Partial<Design>;
const designs: Record<Layout, Design> = {
  food: {
    ...look, name: 'Food', accent: ['#b8431a', '#ff9a70'], tint: ['#ffe3d6', '#3a1f14'],
    art: 'M4 25h38 M8 23a15 15 0 0 1 30 0 M21 6h5 M11 31h24',
  },
  hotel: {
    ...look, name: 'Hotel', accent: ['#8a6100', '#f0c352'], tint: ['#fbeecb', '#33280d'],
    art: 'M6 9h32v22H6z M6 15h32 M13 24h9', liveClock: true,
  },
  gym: {
    ...look, name: 'Gym', accent: ['#1f5fd0', '#8db4ff'], tint: ['#dfe9ff', '#14233f'],
    art: 'M6 15v12 M11 10v22 M11 21h23 M34 10v22 M39 15v12', liveClock: true,
  },
  school: {
    ...look, name: 'School', accent: ['#5a45c4', '#b3a6ff'], tint: ['#e8e4ff', '#241d45'],
    art: 'M3 17l19-9 19 9-19 9z M10 21v8q12 9 24 0v-8 M40 18v12', liveClock: true,
  },
  hospital: {
    ...look, name: 'Hospital', accent: ['#0f7a5a', '#62d3ab'], tint: ['#d5f3e7', '#0e2f25'],
    art: 'M18 7h9v9h9v9h-9v9h-9v-9H9v-9h9z', liveClock: true,
  },
  logistics: {
    ...look, name: 'Courier', accent: ['#0b7285', '#6fd0e0'], tint: ['#d6f1f5', '#0d2c33'],
    art: 'M7 31h10q7 0 7-8t7-8h5 M6 27v8 M36 11v8', refreshMs: 30000, hideBalancePreference: true,
  },
  empty: {
    ...look, name: 'Profile', accent: ['#0a0a0a', '#ffffff'], tint: ['#f5f5f5', '#1a1a1a'],
    art: 'M8 20h28', hideBalancePreference: true,
  },
};
/** Fills for a status pill or a scanned code; text on them is always `ink`. */
export const parcelTones = { waiting: '#ffe08a', moving: '#c5d8ff', near: '#bdeed6', wrong: '#ffc9bd', ink: '#0a0a0a' } as const;
const statusTones: Record<string, keyof typeof parcelTones> = {
  placed: 'waiting', booked: 'waiting', open: 'waiting',
  preparing: 'moving', picked_up: 'moving', in_transit: 'moving',
  ready: 'near', out_for_delivery: 'near', delivered: 'near', resolved: 'near',
  cancelled: 'wrong', failed: 'wrong', overdue: 'wrong',
};
/** Yellow waiting, blue under way, green ready or done, red went wrong. Always with the word, never colour alone. */
export const statusFill = (status: string): string | undefined =>
  Object.hasOwn(statusTones, status) ? parcelTones[statusTones[status]] : undefined;
const kinds: Record<string, { kinds: string[]; layout: Layout }> = {
  cafeteria: { kinds: ['guest', 'employee', 'resident', 'customer'], layout: 'food' },
  restaurant: { kinds: ['guest', 'employee', 'resident', 'customer'], layout: 'food' },
  hotel: { kinds: ['guest', 'resident', 'employee', 'customer'], layout: 'hotel' },
  gym: { kinds: ['member'], layout: 'gym' },
  school: { kinds: ['student'], layout: 'school' },
  hospital: { kinds: ['patient'], layout: 'hospital' },
  logistics: { kinds: ['customer'], layout: 'logistics' },
};
const middle: Record<Layout, Tab[]> = {
  food: ['Order', 'Orders'],
  hotel: ['Order', 'Orders'],
  gym: ['Classes'],
  school: ['Timetable', 'Fees'],
  hospital: [],
  logistics: ['Parcels'],
  empty: [],
};
export function verticalConfig(vertical: string, kind?: string) {
  const entry = Object.hasOwn(kinds, vertical) ? kinds[vertical] : undefined;
  let layout: Layout = entry && (!kind || entry.kinds.includes(kind)) ? entry.layout : 'empty';
  if (layout === 'hotel' && kind && !['guest', 'resident'].includes(kind)) layout = 'food';
  const design = vertical === 'hotel' && layout === 'food' ? designs.hotel : designs[layout];
  const tabs: Tab[] = ['Home', ...middle[layout], 'Profile'];
  return {
    ...design,
    name:
      vertical === 'cafeteria'
        ? 'Cafeteria'
        : vertical === 'restaurant'
          ? 'Restaurant'
          : design.name,
    layout,
    tabs,
    barcode: barcodeBusinesses.includes(vertical),
  };
}
export type VerticalConfig = ReturnType<typeof verticalConfig>;
