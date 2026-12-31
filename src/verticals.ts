import type { TextStyle } from 'react-native';

export type Tab = 'Home' | 'Order' | 'Orders' | 'Classes' | 'Timetable' | 'Fees' | 'Parcels' | 'Profile';
/** The name a customer sees for a tab. */
export const tabLabel = (tab: Tab) => (tab === 'Orders' ? 'History' : tab);
export type Layout = 'food' | 'gym' | 'school' | 'hotel' | 'hospital' | 'logistics' | 'empty';
type Design = {
  name: string;
  accent: string;
  tint: string;
  /** Card corner radius; nested elements use less. */
  radius: number;
  /** Button radius; chips use 8, pills are only for status badges. */
  buttonRadius: number;
  /** Focal figure type (big numbers and the band headline). */
  display: TextStyle;
  /** Card and section titles. */
  heading: TextStyle;
  bodySize: number;
  /** Fill of the blue focal band (cart bar, band cards, badges), and the white ink on it. */
  band: string;
  bandInk: string;
  /** Who handles payments and requests, as customers call it. */
  desk: string;
  /** Refresh Home this often (ms) while it is open, for things that change on their own. */
  refreshMs?: number;
  /** Home shows times that move (next class, next dose), so redraw it every minute. */
  liveClock?: boolean;
  hideBalancePreference?: boolean;
};
// Every business shares this look (DESIGN.md); each adds its own colours, icon and settings.
// Shared screens read these settings; they never check which business it is.
// The page, card and text colours are in theme.ts. Status colours encode meaning.
const look = {
  radius: 17, buttonRadius: 14,
  display: { fontWeight: '700', letterSpacing: -0.4 },
  heading: { fontSize: 18, lineHeight: 25, fontWeight: '700', letterSpacing: -0.2 },
  desk: 'front desk',
  bodySize: 15, accent: '#2563eb', tint: '#7fb0ff', band: '#2563eb', bandInk: '#ffffff',
} satisfies Partial<Design>;
const designs: Record<Layout, Design> = {
  food: {
    ...look, name: 'Food',
  },
  hotel: {
    ...look, name: 'Hotel', liveClock: true,
  },
  gym: {
    ...look, name: 'Gym', liveClock: true,
  },
  school: {
    ...look, name: 'School', desk: 'school office', liveClock: true,
  },
  hospital: {
    ...look, name: 'Hospital', liveClock: true,
  },
  logistics: {
    ...look, name: 'Courier', refreshMs: 30000, hideBalancePreference: true,
  },
  empty: {
    ...look, name: 'Profile', hideBalancePreference: true,
  },
};
/** Status colours and the courier's palette; text on them is always `ink`. */
export const parcelTones = {
  yellow: '#ffdc94', blue: '#cfe0ff', red: '#ffbdb2', mint: '#b8ecd2', green: '#86dbb0', ink: '#111111',
} as const;
/** One colour per status everywhere: yellow waiting, blue under way, mint nearly there, green done, red went wrong. */
const statusTones: Record<string, Exclude<keyof typeof parcelTones, 'ink'>> = {
  placed: 'yellow', booked: 'yellow', open: 'yellow',
  preparing: 'blue', picked_up: 'blue', in_transit: 'blue',
  ready: 'mint', out_for_delivery: 'mint',
  delivered: 'green', resolved: 'green',
  cancelled: 'red', failed: 'red', overdue: 'red',
};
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
  };
}
export type VerticalConfig = ReturnType<typeof verticalConfig>;
