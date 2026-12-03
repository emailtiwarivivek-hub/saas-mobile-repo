import { Platform, useColorScheme } from 'react-native';

const light = { page: '#f6f6f3', paper: '#ffffff', ink: '#191a19', muted: '#5f625f', line: '#d5d6d2', focus: '#1d4ed8' };
const dark = { page: '#151615', paper: '#202220', ink: '#f4f4ef', muted: '#b2b5ae', line: '#50534f', focus: '#9cbcff' };
export const useTheme = () => useColorScheme() === 'dark' ? dark : light;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, section: 48, wide: 64 };
export const size = { control: 48, mark: 36, form: 400, desktop: 800, page: 1080, ticket: 256, counter: 400, mobileCounter: 128 };
export const radius = 8;
export const type = {
  title: { fontSize: 36, lineHeight: 44, fontWeight: '600', letterSpacing: -1.5 },
  brand: { fontSize: 28, lineHeight: 36, fontWeight: '700', letterSpacing: -1.2 },
  heading: { fontSize: 24, lineHeight: 32, fontWeight: '600', letterSpacing: -0.6 },
  text: { fontSize: 16, lineHeight: 24 },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  mono: { fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), fontVariant: ['tabular-nums'] as ['tabular-nums'] },
} as const;
export const ticket = { counter: '#242623', paper: '#f1f0e9', ink: '#222420', muted: '#555951', line: '#999c92' };
