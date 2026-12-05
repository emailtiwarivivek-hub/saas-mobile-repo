import { Appearance, Platform } from 'react-native';
import { useState } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { buildRoot } from './src/ribs/root/builder';
import { MotionProvider } from './src/motion';
import { RootRouter } from './src/ribs/root/router';
import { restoreThemeMode } from './src/theme';

void restoreThemeMode();

if (Platform.OS === 'android') Appearance.setColorScheme('auto');

export default function App() {
  const [root] = useState(buildRoot);
  return <SafeAreaProvider>
    <QueryClientProvider client={root.queries}><MotionProvider><RootRouter root={root} /></MotionProvider></QueryClientProvider>
  </SafeAreaProvider>;
}
