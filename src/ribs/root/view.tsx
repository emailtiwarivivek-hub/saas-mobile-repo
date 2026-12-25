import type { ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { ToastHost } from '../../toast';

const allEdges = ['top', 'right', 'bottom', 'left'] as const;
const bottomSideEdges = ['right', 'bottom', 'left'] as const;
const noEdges = [] as const;

export function RootView({ children, darkPanel, darkTop = false }: { children: ReactNode; darkPanel: boolean; darkTop?: boolean }) {
  const c = useTheme();
  return <SafeAreaView edges={darkPanel ? noEdges : darkTop ? bottomSideEdges : allEdges} style={{ flex: 1, backgroundColor: darkPanel ? (c.dark ? '#181818' : '#212121') : c.page }}>
    {!darkPanel && !darkTop && <StatusBar style={c.dark ? 'light' : 'dark'} />}{children}<ToastHost />
  </SafeAreaView>;
}
