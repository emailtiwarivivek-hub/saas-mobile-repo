import { ApiError } from './apiError';
import { cleanEvent } from './cleanEvent';

let capture: typeof import('@sentry/react-native').captureException | undefined;

export function startMonitoring() {
  if (!process.env.EXPO_PUBLIC_SENTRY_DSN || capture) return;

  // eslint-disable-next-line @typescript-eslint/no-require-imports -- load synchronously only with a DSN
  const Sentry: typeof import('@sentry/react-native') = require('@sentry/react-native');
  let sent = 0;
  Sentry.init({
    dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
    environment: __DEV__ ? 'development' : 'production',
    enableNativeNagger: false,
    sendDefaultPii: false,
    sendClientReports: false,
    enableAutoSessionTracking: false,
    enableAutoPerformanceTracing: false,
    enableWatchdogTerminationTracking: false,
    enableAppHangTracking: false,
    enableNdkAppHangTracking: false,
    enableLogs: false,
    enableMetrics: false,
    attachScreenshot: false,
    attachViewHierarchy: false,
    enableMemoryIntrospection: false,
    maxBreadcrumbs: 0,
    enableAutoBreadcrumbTracking: false,
    enableNetworkBreadcrumbs: false,
    enableNetworkEventBreadcrumbs: false,
    enableActivityLifecycleBreadcrumbs: false,
    enableAppLifecycleBreadcrumbs: false,
    enableSystemEventBreadcrumbs: false,
    enableAppComponentBreadcrumbs: false,
    // Native crashes bypass JS beforeSend. Discard sensitive native messages
    // there while letting JS messages through to the scrubber below.
    ignoreErrors: [/.*(?:@|:\/\/|[a-fA-F\d]{8}-(?:[a-fA-F\d]{4}-){3}[a-fA-F\d]{12}|\d(?:[\s+-]*\d){5,}).*/],
    integrations: defaults => defaults.filter(i => !['Breadcrumbs', 'HttpContext', 'InboundFilters'].includes(i.name)),
    beforeSend(event, hint) {
      if (hint.originalException instanceof ApiError || sent >= 10) return null;
      sent++;
      return cleanEvent(event);
    },
  });
  capture = Sentry.captureException;
}

export function report(error: unknown) {
  capture?.(error);
}
