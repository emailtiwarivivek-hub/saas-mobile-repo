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
  surface: string;
  darkSurface: string;
  /** Card corner radius; nested elements use less. */
  radius: number;
  /** Button and chip radius (999 = pill). */
  buttonRadius: number;
  /** soft: one light two-layer shadow; flat: hairline only. */
  elevation: 'soft' | 'flat';
  /** Focal figure type (big numbers and the band headline). */
  display: TextStyle;
  /** Card and section titles. */
  heading: TextStyle;
  bodySize: number;
  /** The focal block: 'band' is a dark block, 'card' is a white card with an accent action. */
  focal: 'band' | 'card';
  band: string;
  bandInk: string;
  /** Primary action colour inside this business. */
  primary: string;
  art: string;
  /** Pastel tints that mean something (school subjects), light then dark. */
  tints?: { light: string[]; dark: string[] };
  /** The Home headline; the second part is highlighted. */
  prompt?: [string, string];
  /** Refresh Home this often (ms) while it is open, for things that change on their own. */
  refreshMs?: number;
  /** Home shows times that move (next class, next dose), so redraw it every minute. */
  liveClock?: boolean;
  /** Typeface of this business; Plus Jakarta Sans when missing. */
  font?: 'poppins';
  /** Borderless cards that stand out by their fill only. */
  flat?: boolean;
  /** Neutral colours that differ from the shared ones in theme.ts. */
  palette?: Record<'light' | 'dark', Partial<Record<'tile' | 'ink' | 'muted' | 'subtle' | 'line' | 'cta' | 'ctaInk', string>>>;
  /** Header with a large page title and outlined round buttons, on the page colour in dark mode. */
  largeTitle?: boolean;
  homeNoticesLast?: boolean;
  labelledTabs?: boolean;
  hideBalancePreference?: boolean;
};
// The principle each business borrows is described in DESIGN.md. Shared screens read these settings; they never check which business it is.
const designs: Record<Layout, Design> = {
  food: {
    name: 'Food', accent: '#c2410c', tint: '#ffedd5',
    page: '#ffffff', darkPage: '#161616', surface: '#ffffff', darkSurface: '#1c1c1c',
    radius: 22, buttonRadius: 999, elevation: 'soft',
    display: { fontWeight: '600', letterSpacing: -0.6 },
    heading: { fontSize: 18, lineHeight: 26, fontWeight: '600', letterSpacing: -0.2 },
    bodySize: 16, focal: 'band', band: '#7c2d12', bandInk: '#fff7ed', primary: '#c2410c',
    art: 'M4 25h38 M8 23a15 15 0 0 1 30 0 M21 6h5 M11 31h24',
    prompt: ['What are you craving', 'today?'],
  },
  hotel: {
    name: 'Hotel', accent: '#166534', tint: '#dcfce7',
    page: '#ffffff', darkPage: '#161616', surface: '#ffffff', darkSurface: '#1c1c1c',
    radius: 22, buttonRadius: 999, elevation: 'soft',
    display: { fontWeight: '600', letterSpacing: -0.6 },
    heading: { fontSize: 18, lineHeight: 26, fontWeight: '600', letterSpacing: -0.2 },
    bodySize: 16, focal: 'band', band: '#14532d', bandInk: '#f0fdf4', primary: '#166534',
    art: 'M6 9h32v22H6z M6 15h32 M13 24h9',
    prompt: ['How can we make your stay', 'better?'], liveClock: true,
  },
  gym: {
    name: 'Gym', accent: '#ea580c', tint: '#ffedd5',
    page: '#ffffff', darkPage: '#161616', surface: '#ffffff', darkSurface: '#1c1c1c',
    radius: 22, buttonRadius: 999, elevation: 'soft',
    display: { fontWeight: '600', letterSpacing: -0.6 },
    heading: { fontSize: 18, lineHeight: 26, fontWeight: '600', letterSpacing: -0.2 },
    bodySize: 16, focal: 'band', band: '#9a3412', bandInk: '#fff7ed', primary: '#ea580c',
    art: 'M6 15v12 M11 10v22 M11 21h23 M34 10v22 M39 15v12',
    prompt: ['Ready to move', 'today?'], liveClock: true,
  },
  school: {
    name: 'School', accent: '#1d4ed8', tint: '#dbeafe',
    page: '#ffffff', darkPage: '#161616', surface: '#ffffff', darkSurface: '#1c1c1c',
    radius: 22, buttonRadius: 999, elevation: 'soft',
    display: { fontWeight: '600', letterSpacing: -0.6 },
    heading: { fontSize: 18, lineHeight: 26, fontWeight: '600', letterSpacing: -0.2 },
    bodySize: 16, focal: 'band', band: '#1e3a8a', bandInk: '#ffffff', primary: '#1d4ed8',
    art: 'M3 17l19-9 19 9-19 9z M10 21v8q12 9 24 0v-8 M40 18v12',
    prompt: ["What's happening", 'today?'], liveClock: true,
    tints: {
      light: ['#ffedd5', '#fce7f3', '#dcfce7', '#ede9fe', '#e0f2fe', '#fef9c3'],
      dark: ['#3a2a1c', '#3a2230', '#1c3326', '#2b2642', '#1c2f3d', '#3a3520'],
    },
  },
  hospital: {
    name: 'Hospital', accent: '#0f766e', tint: '#ccfbf1',
    page: '#ffffff', darkPage: '#161616', surface: '#ffffff', darkSurface: '#1c1c1c',
    radius: 22, buttonRadius: 999, elevation: 'soft',
    display: { fontWeight: '600', letterSpacing: -0.6 },
    heading: { fontSize: 18, lineHeight: 26, fontWeight: '600', letterSpacing: -0.2 },
    bodySize: 16, focal: 'band', band: '#134e4a', bandInk: '#f0fdfa', primary: '#0f766e',
    art: 'M18 7h9v9h9v9h-9v9h-9v-9H9v-9h9z',
    prompt: ['How are you feeling', 'today?'], liveClock: true,
  },
  logistics: {
    name: 'Courier', accent: '#111214', tint: '#F9CD61',
    page: '#ffffff', darkPage: '#1b1b1b', surface: '#f3f4f8', darkSurface: '#282828',
    radius: 22, buttonRadius: 999, elevation: 'flat', font: 'poppins', flat: true, largeTitle: true,
    palette: {
      light: { tile: '#ffffff', ink: '#1b1b1b', muted: '#5f6673', line: '#e1e4ea', cta: '#1b1b1b' },
      dark: { tile: '#3f3f3f', ink: '#ffffff', muted: '#a3a3a3', line: '#3f3f3f', cta: '#ffffff', ctaInk: '#1b1b1b' },
    },
    display: { fontWeight: '600', letterSpacing: -0.4 },
    heading: { fontSize: 17, lineHeight: 26, fontWeight: '500', letterSpacing: 0 },
    bodySize: 15, focal: 'band', band: '#1b1b1b', bandInk: '#ffffff', primary: '#111214',
    art: 'M7 31h10q7 0 7-8t7-8h5 M6 27v8 M36 11v8',
    homeNoticesLast: true, labelledTabs: true, refreshMs: 30000, hideBalancePreference: true,
  },
  empty: {
    name: 'Profile', accent: '#111214', tint: '#e5e7eb',
    page: '#ffffff', darkPage: '#161616', surface: '#ffffff', darkSurface: '#1c1c1c',
    radius: 22, buttonRadius: 999, elevation: 'soft',
    display: { fontWeight: '600', letterSpacing: -0.6 },
    heading: { fontSize: 18, lineHeight: 26, fontWeight: '600', letterSpacing: -0.2 },
    bodySize: 16, focal: 'band', band: '#111214', bandInk: '#ffffff', primary: '#111214',
    art: 'M8 20h28', hideBalancePreference: true,
  },
};
/** Six soft colours every business shares for tiles and icons, so screens aren't only black and white: fill then ink, light and dark. */
export const pastels = {
  light: { fill: ['#ffedd5', '#fce7f3', '#dcfce7', '#ede9fe', '#e0f2fe', '#fef9c3'], ink: ['#c2410c', '#be185d', '#15803d', '#6d28d9', '#0369a1', '#a16207'] },
  dark: { fill: ['#3a2a1c', '#3a2230', '#1c3326', '#2b2642', '#1c2f3d', '#3a3520'], ink: ['#fdba74', '#f9a8d4', '#86efac', '#c4b5fd', '#7dd3fc', '#fde047'] },
};
export const parcelTones = {
  yellow: '#F9CD61', violet: '#7679FE', coral: '#F66554', mint: '#C6D6C8', green: '#2FB865', ink: '#1b1b1b',
} as const;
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
