import type { ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';

export function RootView({ children }: { children: ReactNode }) {
  const c = useTheme();
  return <SafeAreaView style={{ flex: 1, backgroundColor: c.page }}>
    <StatusBar style="auto" />{children}
  </SafeAreaView>;
}
