import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
  globalIgnores([
    'dist',
    'coverage',
    'playwright-report',
    'test-results',
    '.agents',
    '.codex',
    '.tmp-*',
  ]),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: {
        ...globals.browser,
        __CUSTOMER_API_URL__: 'readonly',
        __CUSTOMER_USE_MOCK__: 'readonly',
      },
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
  {
    files: [
      'server/**/*.js',
      '**/*.config.{js,cjs}',
      '**/*.test.{js,jsx}',
      'tests/**/*.{js,cjs}',
    ],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['src/**/__tests__/**/*.{js,jsx}', 'tests/customer/**/*.{js,cjs}'],
    languageOptions: { globals: globals.jest },
  },
]);
