import { Linking } from 'react-native';

const origin = (process.env.EXPO_PUBLIC_WEB_URL ?? process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
export const webPageUrl = (route: string) => origin + '/' + route;
export const openWebPage = (route: string) => Linking.openURL(webPageUrl(route));
