import { Appearance, Platform } from 'react-native';
import { useState } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { buildRoot } from './src/ribs/root/builder';
import { MotionProvider } from './src/motion';
import { RootRouter } from './src/ribs/root/router';
import { restoreThemeMode } from './src/theme';
import { useFonts } from 'expo-font';
import { fonts } from './src/text';

void restoreThemeMode();

if (Platform.OS === 'android') Appearance.setColorScheme('auto');

export default function App() {
  const [root] = useState(buildRoot);
  const [loaded, failed] = useFonts(fonts);
  if (!loaded && !failed) return null; // system font if the files fail to load
  return <SafeAreaProvider>
    <QueryClientProvider client={root.queries}><MotionProvider><RootRouter root={root} /></MotionProvider></QueryClientProvider>
  </SafeAreaProvider>;
}
