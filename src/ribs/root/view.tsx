import type { ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { ToastHost } from '../../toast';

export function RootView({ children, darkPanel }: { children: ReactNode; darkPanel: boolean }) {
  const c = useTheme();
  return <SafeAreaView style={{ flex: 1, backgroundColor: darkPanel ? '#0b0b0c' : c.page }}>
    <StatusBar style={darkPanel || c.dark ? 'light' : 'dark'} />{children}<ToastHost />
  </SafeAreaView>;
}
