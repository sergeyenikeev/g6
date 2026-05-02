import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    exclude: ['node_modules', 'dist', 'release', 'tests/e2e/**'],
    coverage: {
      reporter: ['text', 'html', 'json-summary'],
      include: ['src/core/**/*.ts', 'src/generator/**/*.ts', 'src/storage/**/*.ts', 'src/ads/**/*.ts', 'src/sdk/**/*.ts', 'src/localization/**/*.ts'],
      exclude: ['src/main.ts'],
    },
  },
});
