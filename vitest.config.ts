import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    include: ['tests/unit/**/*.test.ts'],
    coverage: {
      include: ['src/core/**', 'src/plugins/**/*.ts'],
      // Pointer handling needs a real browser. `tests/e2e` covers it.
      exclude: [
        'src/plugins/multi-image/index.ts',
        'src/plugins/zoom/index.ts',
        'src/core/input.ts',
        'src/core/types.ts',
        'src/core/wrapper.ts',
      ],
      thresholds: { lines: 90, functions: 90 },
    },
  },
});
