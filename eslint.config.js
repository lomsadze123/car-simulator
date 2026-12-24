import js from '@eslint/js';
import prettier from 'eslint-config-prettier/flat';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

// Simulation, sound, data, diagnosis and service are plain TypeScript: they must run in tests without a browser.
const pureOnly = {
  group: ['react', 'react/*', 'react-dom', 'react-dom/*', 'three', 'three/*', '@react-three/*'],
  message: 'Pure module: no React or Three.js here (see docs/design.md).',
};
const noOutward = {
  group: ['**/scene/**', '**/ui/**', '**/store/**'],
  message: 'Pure modules must not import from scene, ui or store.',
};

export default defineConfig([
  { ignores: ['dist/**', 'coverage/**'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  { languageOptions: { globals: globals.browser } },
  {
    files: ['src/sim/**', 'src/sound/**', 'src/data/**', 'src/diagnosis/**', 'src/service/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: [pureOnly, noOutward] }] },
  },
  // Must stay last: turns off every rule that conflicts with Prettier.
  prettier,
]);
