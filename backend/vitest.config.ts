import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    environment: 'node',
    // CDK synth in the IAM tests takes a few seconds.
    testTimeout: 60_000,
  },
});
