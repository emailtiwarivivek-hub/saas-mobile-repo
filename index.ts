import { registerRootComponent } from 'expo';
import { Appearance, Platform } from 'react-native';

import App from './App';

if (Platform.OS === 'android') Appearance.setColorScheme('auto');

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
