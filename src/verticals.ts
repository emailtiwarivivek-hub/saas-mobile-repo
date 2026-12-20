import type { TextStyle } from 'react-native';

export type Tab = 'Home' | 'Order' | 'Orders' | 'Classes' | 'Timetable' | 'Fees' | 'Parcels' | 'Profile';
/** The name a customer sees for a tab. */
export const tabLabel = (tab: Tab) => (tab === 'Orders' ? 'History' : tab);
export type Layout = 'food' | 'gym' | 'school' | 'hotel' | 'hospital' | 'logistics' | 'empty';
type Design = {
  name: string;
  accent: string;
  tint: string;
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
  /** Bars and lines in graphs; readable on light and dark cards. */
  graph: string;
  /** Refresh Home this often (ms) while it is open, for things that change on their own. */
  refreshMs?: number;
  /** Home shows times that move (next class, next dose), so redraw it every minute. */
  liveClock?: boolean;
  /** Neutral colours that differ from the shared ones in theme.ts. */
  palette: Record<'light' | 'dark', Partial<Record<'tile' | 'ink' | 'muted' | 'subtle' | 'line' | 'cta' | 'ctaInk', string>>>;
  hideBalancePreference?: boolean;
};
// Every business shares this look (DESIGN.md); each adds its own colours, icon and settings.
// Shared screens read these settings; they never check which business it is.
// Gallery chrome: pale blue-grey page, white bordered cards, navy ink, solid Blade blue.
// Colour beyond blue/navy only encodes status (statusFill below, kept as-is).
const look = {
  page: '#f7f9fc', darkPage: '#1b1b1b', topBar: '#f7f9fc', surface: '#ffffff', darkSurface: '#282828',
  radius: 14, buttonRadius: 12,
  palette: {
    light: { tile: '#eef4fe', ink: '#0b1e4b', muted: '#46597e', subtle: '#5b6e94', line: '#d9e2f0', cta: '#1d4ed8', ctaInk: '#ffffff' },
    dark: { tile: '#3f3f3f', ink: '#ffffff', muted: '#b0b0b0', subtle: '#a3a3a3', line: '#3f3f3f', cta: '#ffffff', ctaInk: '#1b1b1b' },
  },
  display: { fontWeight: '600', letterSpacing: -0.4 },
  heading: { fontSize: 17, lineHeight: 26, fontWeight: '500', letterSpacing: 0 },
  bodySize: 15, accent: '#1d4ed8', primary: '#1d4ed8', band: '#0b1e4b', bandInk: '#ffffff',
} satisfies Partial<Design>;
const designs: Record<Layout, Design> = {
  food: {
    ...look, name: 'Food', tint: '#c7dbfa', graph: '#2e6be6',
    art: 'M4 25h38 M8 23a15 15 0 0 1 30 0 M21 6h5 M11 31h24',
  },
  hotel: {
    ...look, name: 'Hotel', tint: '#bfd9f6', graph: '#1a8a94',
    art: 'M6 9h32v22H6z M6 15h32 M13 24h9', liveClock: true,
  },
  gym: {
    ...look, name: 'Gym', tint: '#c9d8fb', graph: '#2e6be6',
    art: 'M6 15v12 M11 10v22 M11 21h23 M34 10v22 M39 15v12', liveClock: true,
  },
  school: {
    ...look, name: 'School', tint: '#c3d4f8', graph: '#2e6be6',
    art: 'M3 17l19-9 19 9-19 9z M10 21v8q12 9 24 0v-8 M40 18v12', liveClock: true,
  },
  hospital: {
    ...look, name: 'Hospital', tint: '#bfe0ec', graph: '#1a8a94',
    art: 'M18 7h9v9h9v9h-9v9h-9v-9H9v-9h9z', liveClock: true,
  },
  logistics: {
    ...look, name: 'Courier', tint: '#c7dbfa', graph: '#2e6be6',
    art: 'M7 31h10q7 0 7-8t7-8h5 M6 27v8 M36 11v8', refreshMs: 30000, hideBalancePreference: true,
  },
  empty: {
    ...look, name: 'Profile', tint: '#dbe7f7', graph: '#2e6be6',
    art: 'M8 20h28', hideBalancePreference: true,
  },
};
/** Pale-blue fills with blue/navy inks for tiles and icons (deep blue tints in dark): fill then ink. No rainbow. */
export const pastels = {
  light: { fill: ['#e3edfd', '#e8f1fe', '#dfeafd', '#eef4fe', '#e1ecfb', '#e6effc'], ink: ['#1d4ed8', '#1e40af', '#0b1e4b', '#1d4ed8', '#2456c4', '#173a8a'] },
  dark: { fill: ['#1e2c47', '#1c2a44', '#223354', '#1e2c47', '#1a2942', '#20304e'], ink: ['#a9c6f5', '#bcd3f7', '#c7dbfa', '#a9c6f5', '#b4cdf6', '#c2d7f9'] },
};
/** Status colours and the courier's palette; text on them is always `ink`. */
export const parcelTones = {
  yellow: '#F9CD61', violet: '#7679FE', coral: '#F66554', mint: '#C6D6C8', green: '#2FB865', ink: '#1b1b1b',
} as const;
/** One colour per status everywhere: yellow waiting, violet under way, mint nearly there, green done, coral went wrong. */
const statusTones: Record<string, Exclude<keyof typeof parcelTones, 'ink'>> = {
  placed: 'yellow', booked: 'yellow', open: 'yellow',
  preparing: 'violet', picked_up: 'violet', in_transit: 'violet',
  ready: 'mint', out_for_delivery: 'mint',
  delivered: 'green', resolved: 'green',
  cancelled: 'coral', failed: 'coral', overdue: 'coral',
};
export const statusFill = (status: string): string | undefined =>
  Object.hasOwn(statusTones, status) ? parcelTones[statusTones[status]] : undefined;
/** Deck card surfaces in light mode, in order: white and pale-blue tints (dark mode uses the paper token). */
export const deckTones: Record<Layout, string[]> = {
  logistics: ['#ffffff', '#eef4fe', '#e3edfd'],
  food: ['#ffffff', '#eef4fe', '#e3edfd'],
  hotel: ['#eef4fe', '#ffffff', '#e3edfd'],
  gym: ['#ffffff', '#e3edfd', '#eef4fe'],
  school: ['#eef4fe', '#e3edfd', '#ffffff'],
  hospital: ['#ffffff', '#e8f2f8', '#eef4fe'],
  empty: ['#ffffff'],
};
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
  };
}
export type VerticalConfig = ReturnType<typeof verticalConfig>;
