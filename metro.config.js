const { getDefaultConfig } = require('expo/metro-config');

if (process.env.EXPO_PUBLIC_POSTHOG_KEY) {
  module.exports = require('posthog-react-native/metro').getPostHogExpoConfig(__dirname);
} else {
  // Metro follows even a guarded require when building the dependency graph.
  const config = getDefaultConfig(__dirname);
  const resolve = config.resolver.resolveRequest;
  config.resolver.resolveRequest = (context, name, platform) =>
    name === 'posthog-react-native' ? { type: 'empty' } : (resolve ?? context.resolveRequest)(context, name, platform);
  module.exports = config;
}
