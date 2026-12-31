import { Platform } from 'react-native';
import { cleanEvent } from './cleanEvent';

let capture: ((error: unknown) => void) | undefined;

export function startMonitoring() {
  if (!process.env.EXPO_PUBLIC_POSTHOG_KEY || capture) return;

  // eslint-disable-next-line @typescript-eslint/no-require-imports -- load synchronously only with a key
  const { PostHog }: typeof import('posthog-react-native') = require('posthog-react-native');
  let sent = 0;
  const posthog = new PostHog(process.env.EXPO_PUBLIC_POSTHOG_KEY, {
    host: process.env.EXPO_PUBLIC_POSTHOG_HOST || 'https://eu.i.posthog.com',
    errorTracking: { autocapture: { uncaughtExceptions: true, unhandledRejections: true, console: false } },
    flushAt: 1, // send at once instead of in groups
    persistence: Platform.OS === 'web' ? 'memory' : 'file', // on a phone, a crash is saved and sent at the next start
    // Errors only: nothing about what people do in the app.
    captureAppLifecycleEvents: false,
    disableRemoteFeatureFlags: true,
    disableSurveys: true,
    setDefaultPersonProperties: false,
    personProfiles: 'never',
    before_send(event) {
      const cleaned = sent < 10 ? cleanEvent(event) : null;
      if (cleaned) sent++;
      return cleaned;
    },
  });
  capture = error => posthog.captureException(error);
}

export function report(error: unknown) {
  capture?.(error);
}
