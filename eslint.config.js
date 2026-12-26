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
  // The package root loads every icon at startup, so icons come from src/icons.ts (types are fine).
  {
    files: ['**/*.ts', '**/*.tsx'],
    rules: {
      '@typescript-eslint/no-restricted-imports': ['error', {
        paths: ['lucide-react-native', 'lucide-react-native/icons'].map((name) => ({
          name, allowTypeImports: true, message: 'Add the icon to src/icons.ts and import it from there.',
        })),
      }],
    },
  },
  {
    ignores: ['dist/*'],
  },
]);
