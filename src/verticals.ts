import type { TextStyle } from 'react-native';

export type Tab = 'Home' | 'Order' | 'Orders' | 'Classes' | 'Timetable' | 'Fees' | 'Parcels' | 'Profile';
/** The name a customer sees for a tab. */
/** What owners and staff see; which ones depends on the business and the person's role. */
export type StaffTab = 'Today' | 'Stock' | 'Open orders' | 'Alerts' | 'Account';
export const tabLabel = (tab: Tab | StaffTab) => (tab === 'Orders' ? 'History' : tab === 'Open orders' ? 'Orders' : tab);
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
// Reference chrome: white cards (`surface`) on a white page in light mode, separated by a 1px
// pale-grey hairline and spacing — never grey fills, never shadows. Charcoal primary and hero
// (topBar), coral selection accent, near-black ink. Dark mode is Spotify-like black: near-black
// page, black/charcoal cards, white ink, muted grey secondary, white primary and coral accents (white-on-white
// is the light-mode spec). Status colours encode meaning.
const look = {
  page: '#ffffff', darkPage: '#181818', topBar: '#212121', surface: '#ffffff', darkSurface: '#282828',
  radius: 17, buttonRadius: 14,
  palette: {
    light: { tile: '#f2f2f2', ink: '#111111', muted: '#5a5a5a', subtle: '#636363', line: '#e4e4e4', cta: '#212121', ctaInk: '#ffffff' },
    dark: { tile: '#363636', ink: '#ffffff', muted: '#b3b3b3', subtle: '#a7a7a7', line: '#404040', cta: '#ffffff', ctaInk: '#111111' },
  },
  display: { fontWeight: '700', letterSpacing: -0.4 },
  heading: { fontSize: 18, lineHeight: 25, fontWeight: '700', letterSpacing: -0.2 },
  bodySize: 15, accent: '#ff6b3d', primary: '#212121', band: '#212121', bandInk: '#ffffff',
} satisfies Partial<Design>;
const designs: Record<Layout, Design> = {
  food: {
    ...look, name: 'Food', tint: '#ff6b3d', graph: '#ff6b3d',
    art: 'M4 25h38 M8 23a15 15 0 0 1 30 0 M21 6h5 M11 31h24',
  },
  hotel: {
    ...look, name: 'Hotel', tint: '#858df5', graph: '#212121',
    art: 'M6 9h32v22H6z M6 15h32 M13 24h9', liveClock: true,
  },
  gym: {
    ...look, name: 'Gym', tint: '#ffb36b', graph: '#ff6b3d',
    art: 'M6 15v12 M11 10v22 M11 21h23 M34 10v22 M39 15v12', liveClock: true,
  },
  school: {
    ...look, name: 'School', tint: '#858df5', graph: '#252b7a',
    art: 'M3 17l19-9 19 9-19 9z M10 21v8q12 9 24 0v-8 M40 18v12', liveClock: true,
  },
  hospital: {
    ...look, name: 'Hospital', tint: '#858df5', graph: '#212121',
    art: 'M18 7h9v9h9v9h-9v9h-9v-9H9v-9h9z', liveClock: true,
  },
  logistics: {
    ...look, name: 'Courier', tint: '#ffb36b', graph: '#858df5',
    art: 'M7 31h10q7 0 7-8t7-8h5 M6 27v8 M36 11v8', refreshMs: 30000, hideBalancePreference: true,
  },
  empty: {
    ...look, name: 'Profile', tint: '#f2f2f2', graph: '#212121',
    art: 'M8 20h28', hideBalancePreference: true,
  },
};
/** Flat reference colours for tiles/cards: coral, periwinkle, amber, charcoal, navy, peach (deep tints in dark). */
export const pastels = {
  light: { fill: ['#ff6b3d', '#858df5', '#ffb36b', '#212121', '#252b7a', '#ffd9c2'], ink: ['#111111', '#ffffff', '#111111', '#ffffff', '#ffffff', '#7a3b16'] },
  dark: { fill: ['#8a3b22', '#3a3f7d', '#7a521f', '#404040', '#2a2f5e', '#6b4630'], ink: ['#ffd9cc', '#d6daff', '#ffe3b3', '#ffffff', '#d6daff', '#ffe0c7'] },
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
/** Live-status card fills, in order: charcoal leads (reference lesson card), then flat coral/periwinkle/amber. */
export const deckTones: Record<Layout, string[]> = {
  logistics: ['#212121', '#ffb36b', '#858df5'],
  food: ['#212121', '#ff6b3d', '#858df5'],
  hotel: ['#212121', '#858df5', '#ffb36b'],
  gym: ['#212121', '#ffb36b', '#ff6b3d'],
  school: ['#212121', '#858df5', '#ffb36b'],
  hospital: ['#212121', '#858df5', '#ffb36b'],
  empty: ['#212121'],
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
