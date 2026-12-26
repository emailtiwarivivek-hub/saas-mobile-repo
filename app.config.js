// Sentry's build steps (they upload source maps) only when crash reports are on, so other builds need no Sentry account.
module.exports = ({ config }) => process.env.EXPO_PUBLIC_SENTRY_DSN
  ? { ...config, plugins: [...config.plugins, ['@sentry/react-native', { disableAutoUpload: !process.env.SENTRY_AUTH_TOKEN }]] }
  : config;
