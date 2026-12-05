// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  // React Native Animated values are intentionally mutable and retained with useRef(...).current.
  {
    files: ['src/motion.tsx', 'src/toast.tsx', 'src/ui.tsx'],
    rules: { 'react-hooks/refs': 'off' },
  },
  {
    files: ['src/motion.tsx'],
    rules: { 'react-hooks/immutability': 'off' },
  },
  {
    ignores: ['dist/*'],
  },
]);
