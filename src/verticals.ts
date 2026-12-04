import { Platform, type TextStyle } from 'react-native';

export type Tab = 'Home' | 'Order' | 'Orders' | 'Classes' | 'Timetable' | 'Fees' | 'Profile';
export type Layout = 'food' | 'gym' | 'school' | 'hotel' | 'hospital' | 'logistics' | 'empty';
type Design = {
  name: string;
  accent: string;
  tint: string;
  page: string;
  darkPage: string;
  surface: string;
  darkSurface: string;
  radius: number;
  display: TextStyle;
  art: string;
};
const designs: Record<Layout, Design> = {
  food: {
    name: 'Food',
    accent: '#833e24',
    tint: '#f5e2ce',
    page: '#faf6ef',
    darkPage: '#1c1815',
    surface: '#fffdfa',
    darkSurface: '#25201c',
    radius: 16,
    display: { fontWeight: '800', letterSpacing: -1 },
    art: 'M4 25h38 M8 23a15 15 0 0 1 30 0 M21 6h5 M11 31h24',
  },
  hotel: {
    name: 'Hotel',
    accent: '#465440',
    tint: '#e6e9db',
    page: '#f7f6f0',
    darkPage: '#191b17',
    surface: '#fffefa',
    darkSurface: '#22251f',
    radius: 12,
    display: { fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif', fontWeight: '500' },
    art: 'M6 9h32v22H6z M6 15h32 M13 24h9',
  },
  gym: {
    name: 'Gym',
    accent: '#a53c0c',
    tint: '#f9d7c3',
    page: '#f3f2ee',
    darkPage: '#151615',
    surface: '#fafaf7',
    darkSurface: '#202220',
    radius: 12,
    display: { fontWeight: '900', letterSpacing: -1.4 },
    art: 'M6 15v12 M11 10v22 M11 21h23 M34 10v22 M39 15v12',
  },
  school: {
    name: 'School',
    accent: '#315a89',
    tint: '#deebf7',
    page: '#f7f9fa',
    darkPage: '#161b20',
    surface: '#ffffff',
    darkSurface: '#20262c',
    radius: 12,
    display: { fontWeight: '700', letterSpacing: -0.3 },
    art: 'M9 6h27v30H9z M15 6v30 M19 14h12 M19 21h12 M19 28h8',
  },
  hospital: {
    name: 'Hospital',
    accent: '#146861',
    tint: '#d8eeeb',
    page: '#f8fbfa',
    darkPage: '#141c1b',
    surface: '#ffffff',
    darkSurface: '#1d2726',
    radius: 16,
    display: { fontWeight: '700' },
    art: 'M18 7h9v9h9v9h-9v9h-9v-9H9v-9h9z',
  },
  logistics: {
    name: 'Courier',
    accent: '#474587',
    tint: '#e6e5f3',
    page: '#f5f5f8',
    darkPage: '#181820',
    surface: '#fdfdff',
    darkSurface: '#23232d',
    radius: 12,
    display: { fontWeight: '800', letterSpacing: -0.8 },
    art: 'M7 31h10q7 0 7-8t7-8h5 M6 27v8 M36 11v8',
  },
  empty: {
    name: 'Profile',
    accent: '#404440',
    tint: '#e8eae8',
    page: '#f7f7f5',
    darkPage: '#101110',
    surface: '#ffffff',
    darkSurface: '#1c1d1c',
    radius: 20,
    display: { fontWeight: '700' },
    art: 'M8 20h28',
  },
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
  logistics: [],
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
    ticketPaper: vertical === 'cafeteria' ? { light: '#fff1d9', dark: '#35291d' } : undefined,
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
