import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['.expo/**', 'dist/**', 'landing/vendor/**'] },
  js.configs.recommended,
  {
    files: ['**/*.ts', '**/*.tsx'],
    extends: tseslint.configs.recommended,
  },
  {
    files: ['*.js', 'server/**/*.mjs', 'tests/**/*.mjs'],
    languageOptions: { globals: globals.node },
  },
  {
    files: ['landing/site.js', 'landing/finance.js', 'landing/tools.js'],
    languageOptions: {
      globals: { ...globals.browser, MeiFinance: 'readonly', MeiTools: 'readonly', qrcode: 'readonly', module: 'readonly' },
    },
  },
  {
    files: ['landing/service-worker.js'],
    languageOptions: { globals: globals.serviceworker },
  },
  { rules: { 'no-empty': ['error', { allowEmptyCatch: true }] } },
);
