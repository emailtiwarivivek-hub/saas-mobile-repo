import type { ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { ToastHost } from '../../toast';

const allEdges = ['top', 'right', 'bottom', 'left'] as const;
const bottomSideEdges = ['right', 'bottom', 'left'] as const;
const noEdges = [] as const;

export function RootView({ children, ownEdges, ownTop }: { children: ReactNode; ownEdges: boolean; ownTop: boolean }) {
  const c = useTheme();
  return <SafeAreaView edges={ownEdges ? noEdges : ownTop ? bottomSideEdges : allEdges} style={{ flex: 1, backgroundColor: c.page }}>
    <StatusBar style={c.dark ? 'light' : 'dark'} />{children}<ToastHost />
  </SafeAreaView>;
}
