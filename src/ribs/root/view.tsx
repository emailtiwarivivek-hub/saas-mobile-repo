import type { ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { ToastHost } from '../../toast';

const allEdges = ['top', 'right', 'bottom', 'left'] as const;
const noEdges = [] as const;

export function RootView({ children, darkPanel }: { children: ReactNode; darkPanel: boolean }) {
  const c = useTheme();
  return <SafeAreaView edges={darkPanel ? noEdges : allEdges} style={{ flex: 1, backgroundColor: darkPanel ? '#0b0b0c' : c.page }}>
    {!darkPanel && <StatusBar style={c.dark ? 'light' : 'dark'} />}{children}<ToastHost />
  </SafeAreaView>;
}
