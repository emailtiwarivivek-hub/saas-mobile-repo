import { registerRootComponent } from 'expo';
import App from './App';
import { startMonitoring } from './src/lib/monitor';

startMonitoring();
registerRootComponent(App);
