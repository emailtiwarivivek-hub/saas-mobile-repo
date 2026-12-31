import { registerRootComponent } from 'expo';
import App from './App';
import { startMonitoring } from './src/lib/monitor';

try {
  startMonitoring();
} catch {
  // The app must open even when error reporting can't start.
}
registerRootComponent(App);
