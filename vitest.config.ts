import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['tests/setup/vitest.setup.ts'],
    include: ['tests/**/*.test.ts'],
    reporters: ['default'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'json-summary'],
      reportsDirectory: 'coverage',
      include: [
        'src/core/**/*.ts',
        'src/ads/**/*.ts',
        'src/storage/**/*.ts',
        'src/levels/**/*.ts',
        'src/localization/**/*.ts',
        'src/app/reducer.ts',
      ],
      exclude: ['src/main.ts', 'src/core/types.ts'],
      thresholds: {
        lines: 90,
        functions: 90,
        branches: 80,
        statements: 90,
      },
    },
  },
});
