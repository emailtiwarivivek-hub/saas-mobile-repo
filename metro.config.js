const { getDefaultConfig } = require('expo/metro-config');

if (process.env.EXPO_PUBLIC_SENTRY_DSN) {
  // Leaving out feedback as well breaks builds on Windows. The options file would stop the native side from starting.
  module.exports = require('@sentry/react-native/metro').getSentryExpoConfig(__dirname, { includeWebReplay: false, optionsFile: false });
} else {
  // Metro follows even a guarded require when building the dependency graph.
  const config = getDefaultConfig(__dirname);
  const resolve = config.resolver.resolveRequest;
  config.resolver.resolveRequest = (context, name, platform) =>
    name === '@sentry/react-native' ? { type: 'empty' } : (resolve ?? context.resolveRequest)(context, name, platform);
  module.exports = config;
}
