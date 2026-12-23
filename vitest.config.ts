import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/rules/**/*.test.ts', 'tests/models/**/*.test.ts'],
  },
});
