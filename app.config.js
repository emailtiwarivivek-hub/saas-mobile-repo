// PostHog's build step uploads source maps. It fails a build without a login, so it runs only when there is an upload key.
module.exports = ({ config }) => process.env.EXPO_PUBLIC_POSTHOG_KEY && process.env.HOG_PERSONAL_API_KEY
  ? { ...config, plugins: [...config.plugins, 'posthog-react-native/expo'] }
  : config;
