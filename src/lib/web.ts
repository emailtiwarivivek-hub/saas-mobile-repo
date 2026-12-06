import { Linking } from 'react-native';
import { resolveOrigin } from './origin';

const origin = resolveOrigin(process.env.EXPO_PUBLIC_WEB_URL, process.env.EXPO_PUBLIC_API_URL);
export const webPageUrl = (route: string) => origin + '/' + route;
export const openWebPage = (route: string) => Linking.openURL(webPageUrl(route));
