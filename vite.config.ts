import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  build: {
    // Three.js alone is larger than Vite's default warning limit.
    chunkSizeWarningLimit: 1500,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Some tests drive for half an hour of car time. On a busy computer that takes a while.
    testTimeout: 20_000,
  },
});
