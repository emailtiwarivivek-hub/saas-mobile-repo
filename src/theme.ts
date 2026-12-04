import { createContext, useContext } from 'react';
import type { VerticalConfig } from './verticals';
import { useColorScheme } from 'react-native';

const light = { dark: false, page: '#f7f7f5', paper: '#ffffff', tile: '#f4f5f4', ink: '#101110', muted: '#555b57', line: '#191a191a', focus: '#171817' };
const dark = { dark: true, page: '#101110', paper: '#1c1d1c', tile: '#282a28', ink: '#fafafa', muted: '#bdc2bd', line: '#ffffff28', focus: '#ffffff' };
export const BusinessStyle = createContext<VerticalConfig | null>(null);
export function useTheme() {
  const base = useColorScheme() === 'dark' ? dark : light;
  const design = useContext(BusinessStyle);
  return { ...base, paper: design ? base.dark ? design.darkSurface : design.surface : base.paper,
    cardRadius: design?.radius ?? radius, display: design?.display,
    bodySize: design?.layout === 'hospital' ? 18 : 16 };
}
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, section: 48 };
export const size = { control: 48, mark: 36, form: 440, page: 680 };
export const radius = 20;
export const shadow = { boxShadow: '0px 1px 2px rgba(0,0,0,0.04), 0px 4px 12px rgba(0,0,0,0.04)' } as const;
export const type = {
  title: { fontSize: 36, lineHeight: 41, fontWeight: '700', letterSpacing: -1.6 },
  brand: { fontSize: 28, lineHeight: 36, fontWeight: '700', letterSpacing: -1.2 },
  heading: { fontSize: 24, lineHeight: 32, fontWeight: '700', letterSpacing: -0.6 },
  text: { fontSize: 16, lineHeight: 24 },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  mono: { fontVariant: ['tabular-nums'] as ['tabular-nums'] },
} as const;
