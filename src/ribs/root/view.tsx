import type { ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';

export function RootView({ children, darkPanel }: { children: ReactNode; darkPanel: boolean }) {
  const c = useTheme();
  return <SafeAreaView style={{ flex: 1, backgroundColor: darkPanel ? '#0b0b0c' : c.page }}>
    <StatusBar style={darkPanel ? 'light' : 'auto'} />{children}
  </SafeAreaView>;
}
