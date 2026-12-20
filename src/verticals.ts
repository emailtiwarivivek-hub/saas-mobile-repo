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
// Reference chrome: white page, pale-tint flat cards (never grey), mint primary, deep teal hero
// (topBar), coral selection accent, near-black ink. Each business tints its card surface from its
// own colour (peach/periwinkle/amber/mint; deep tinted surfaces in dark mode on a deep teal page);
// tiles/chips stay stronger pale mint so icon squares read on any card. Status colours encode meaning.
const look = {
  page: '#ffffff', darkPage: '#0a2e28', topBar: '#056354', surface: '#eaf7f0', darkSurface: '#123f35',
  radius: 17, buttonRadius: 14,
  palette: {
    light: { tile: '#d9f0e2', ink: '#111111', muted: '#52605a', subtle: '#5c6862', line: '#d8ecdf', cta: '#55c48d', ctaInk: '#063d33' },
    dark: { tile: '#1d5244', ink: '#f4fbf7', muted: '#b9cdc4', subtle: '#a8bfb4', line: '#2a5f50', cta: '#55c48d', ctaInk: '#063d33' },
  },
  display: { fontWeight: '700', letterSpacing: -0.4 },
  heading: { fontSize: 18, lineHeight: 25, fontWeight: '700', letterSpacing: -0.2 },
  bodySize: 15, accent: '#ff6b3d', primary: '#2da36f', band: '#55c48d', bandInk: '#063d33',
} satisfies Partial<Design>;
const designs: Record<Layout, Design> = {
  food: {
    ...look, name: 'Food', tint: '#ff6b3d', graph: '#ff6b3d', surface: '#fff0e9', darkSurface: '#3a2118',
    art: 'M4 25h38 M8 23a15 15 0 0 1 30 0 M21 6h5 M11 31h24',
  },
  hotel: {
    ...look, name: 'Hotel', tint: '#858df5', graph: '#056354', surface: '#eef0ff', darkSurface: '#23264d',
    art: 'M6 9h32v22H6z M6 15h32 M13 24h9', liveClock: true,
  },
  gym: {
    ...look, name: 'Gym', tint: '#ffb36b', graph: '#ff6b3d', surface: '#fff4e3', darkSurface: '#382a16',
    art: 'M6 15v12 M11 10v22 M11 21h23 M34 10v22 M39 15v12', liveClock: true,
  },
  school: {
    ...look, name: 'School', tint: '#858df5', graph: '#252b7a', surface: '#eef0ff', darkSurface: '#23264d',
    art: 'M3 17l19-9 19 9-19 9z M10 21v8q12 9 24 0v-8 M40 18v12', liveClock: true,
  },
  hospital: {
    ...look, name: 'Hospital', tint: '#55c48d', graph: '#056354',
    art: 'M18 7h9v9h9v9h-9v9h-9v-9H9v-9h9z', liveClock: true,
  },
  logistics: {
    ...look, name: 'Courier', tint: '#ffb36b', graph: '#858df5', surface: '#fff4e3', darkSurface: '#382a16',
    art: 'M7 31h10q7 0 7-8t7-8h5 M6 27v8 M36 11v8', refreshMs: 30000, hideBalancePreference: true,
  },
  empty: {
    ...look, name: 'Profile', tint: '#e7f7ee', graph: '#52b982',
    art: 'M8 20h28', hideBalancePreference: true,
  },
};
/** Flat reference colours for tiles/cards: coral, periwinkle, amber, mint, navy, peach (deep tints in dark). */
export const pastels = {
  light: { fill: ['#ff6b3d', '#858df5', '#ffb36b', '#55c48d', '#252b7a', '#ffd9c2'], ink: ['#111111', '#ffffff', '#111111', '#063d33', '#ffffff', '#7a3b16'] },
  dark: { fill: ['#5a2c1c', '#2e3266', '#5a3d1c', '#1d5244', '#1c2048', '#4a3220'], ink: ['#ffb59d', '#c3c8ff', '#ffd0a0', '#7fe0b2', '#c3c8ff', '#ffd9c2'] },
};
/** Status colours and the courier's palette; text on them is always `ink`. */
export const parcelTones = {
  yellow: '#ffb36b', violet: '#858df5', coral: '#ff6b3d', mint: '#a9e8c6', green: '#55c48d', ink: '#111111',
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
/** Live-status card fills, in order: mint leads (reference lesson card), then flat coral/periwinkle/amber. */
export const deckTones: Record<Layout, string[]> = {
  logistics: ['#55c48d', '#ffb36b', '#858df5'],
  food: ['#55c48d', '#ff6b3d', '#858df5'],
  hotel: ['#55c48d', '#858df5', '#ffb36b'],
  gym: ['#55c48d', '#ffb36b', '#ff6b3d'],
  school: ['#55c48d', '#858df5', '#ffb36b'],
  hospital: ['#55c48d', '#858df5', '#ffb36b'],
  empty: ['#55c48d'],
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
