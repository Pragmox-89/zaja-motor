// ESLint — Expo SDK 58 (config flat)
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'android/*', 'ios/*', '.expo/*', 'node_modules/*'],
  },
  {
    rules: {
      // Patrones legítimos en React Native (Animated refs, init de timestamps)
      'react-hooks/purity': 'off',
      'react-hooks/refs': 'off',
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/exhaustive-deps': 'warn',
      'no-unused-vars': 'warn',
      '@typescript-eslint/no-unused-vars': 'warn',
      '@typescript-eslint/array-type': 'off',
      // falso positivo del resolver con los tipos de expo-notifications
      'import/namespace': 'warn',
    },
  },
]);
