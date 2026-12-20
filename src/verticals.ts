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
  /** Top bar band in light mode (dark mode uses darkPage). */
  topBar: string;
  surface: string;
  darkSurface: string;
  /** Card corner radius; nested elements use less. */
  radius: number;
  /** Button radius; chips use 8, pills are only for status badges and the tab bar. */
  buttonRadius: number;
  /** Focal figure type (big numbers and the band headline). */
  display: TextStyle;
  /** Card and section titles. */
  heading: TextStyle;
  bodySize: number;
  /** Fill of the focal card, and the ink on it. */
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
const look = {
  page: '#ffffff', darkPage: '#1b1b1b', topBar: '#0b1e4b', surface: '#ffffff', darkSurface: '#282828',
  radius: 14, buttonRadius: 12,
  palette: {
    light: { tile: '#ffffff', ink: '#0b1e4b', muted: '#46597e', subtle: '#5b6e94', line: '#d9e2f0', cta: '#1d4ed8', ctaInk: '#ffffff' },
    dark: { tile: '#3f3f3f', ink: '#ffffff', muted: '#b0b0b0', subtle: '#a3a3a3', line: '#3f3f3f', cta: '#ffffff', ctaInk: '#1b1b1b' },
  },
  display: { fontWeight: '600', letterSpacing: -0.4 },
  heading: { fontSize: 17, lineHeight: 26, fontWeight: '500', letterSpacing: 0 },
  bodySize: 15, accent: '#1d4ed8', primary: '#1d4ed8', bandInk: '#1b1b1b',
} satisfies Partial<Design>;
const designs: Record<Layout, Design> = {
  food: {
    ...look, name: 'Food', tint: '#F9CD61', band: '#F9CD61', graph: '#F66554',
    art: 'M4 25h38 M8 23a15 15 0 0 1 30 0 M21 6h5 M11 31h24',
  },
  hotel: {
    ...look, name: 'Hotel', tint: '#C6D6C8', band: '#C6D6C8', graph: '#27A593',
    art: 'M6 9h32v22H6z M6 15h32 M13 24h9', liveClock: true,
  },
  gym: {
    ...look, name: 'Gym', tint: '#FF9A8D', band: '#F66554', graph: '#F66554',
    art: 'M6 15v12 M11 10v22 M11 21h23 M34 10v22 M39 15v12', liveClock: true,
  },
  school: {
    ...look, name: 'School', tint: '#B3B5FF', band: '#7679FE', graph: '#7679FE',
    art: 'M3 17l19-9 19 9-19 9z M10 21v8q12 9 24 0v-8 M40 18v12', liveClock: true,
  },
  hospital: {
    ...look, name: 'Hospital', tint: '#8FD6CB', band: '#8FD6CB', graph: '#27A593',
    art: 'M18 7h9v9h9v9h-9v9h-9v-9H9v-9h9z', liveClock: true,
  },
  logistics: {
    ...look, name: 'Courier', tint: '#F9CD61', band: '#F9CD61', graph: '#7679FE',
    art: 'M7 31h10q7 0 7-8t7-8h5 M6 27v8 M36 11v8', refreshMs: 30000, hideBalancePreference: true,
  },
  empty: {
    ...look, name: 'Profile', tint: '#e5e7eb', band: '#e5e7eb', graph: '#7679FE',
    art: 'M8 20h28', hideBalancePreference: true,
  },
};
/** Six soft colours every business shares for tiles and icons, so screens aren't only black and white: fill then ink, light and dark. */
export const pastels = {
  light: { fill: ['#f3e8d8', '#f3e3ec', '#e2efe4', '#e9e7f5', '#e3edf5', '#f5f0d8'], ink: ['#9a3412', '#9d174d', '#166534', '#5b21b6', '#075985', '#854d0e'] },
  dark: { fill: ['#33291f', '#33242c', '#223028', '#28253a', '#22303a', '#33301f'], ink: ['#fdba74', '#f9a8d4', '#86efac', '#c4b5fd', '#7dd3fc', '#fde047'] },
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
/** Card colours of Home's deck, in order. */
export const deckTones: Record<Layout, string[]> = {
  logistics: [parcelTones.yellow, parcelTones.violet, parcelTones.coral],
  food: [parcelTones.yellow, parcelTones.violet, parcelTones.mint],
  hotel: [parcelTones.mint, parcelTones.yellow, parcelTones.violet],
  gym: [parcelTones.coral, parcelTones.yellow, parcelTones.violet],
  school: [parcelTones.violet, parcelTones.yellow, parcelTones.coral],
  hospital: ['#8FD6CB', parcelTones.violet, parcelTones.yellow],
  empty: [parcelTones.yellow],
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
