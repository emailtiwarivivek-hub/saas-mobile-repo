import { Platform, useColorScheme } from 'react-native';

const light = { dark: false, page: '#ffffff', paper: '#ffffff', tile: '#f4f5f4', ink: '#101110', muted: '#555b57', line: '#d5d8d5', focus: '#171817' };
const dark = { dark: true, page: '#101110', paper: '#1c1d1c', tile: '#282a28', ink: '#fafafa', muted: '#bdc2bd', line: '#555955', focus: '#ffffff' };
export const useTheme = () => useColorScheme() === 'dark' ? dark : light;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, section: 48 };
export const size = { control: 48, mark: 36, form: 440, page: 680 };
export const radius = 20;
export const shadow = { boxShadow: '0px 3px 14px rgba(0, 0, 0, 0.09)' } as const;
export const type = {
  title: { fontSize: 36, lineHeight: 41, fontWeight: '700', letterSpacing: -1.6 },
  brand: { fontSize: 28, lineHeight: 36, fontWeight: '700', letterSpacing: -1.2 },
  heading: { fontSize: 24, lineHeight: 32, fontWeight: '700', letterSpacing: -0.6 },
  text: { fontSize: 16, lineHeight: 24 },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  mono: { fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), fontVariant: ['tabular-nums'] as ['tabular-nums'] },
} as const;
