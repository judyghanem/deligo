import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// Load server/.env, then point the API at the separate TEST database.
if (existsSync('.env')) process.loadEnvFile('.env');
process.env.DB_CONNECTION_STRING = (process.env.DB_CONNECTION_STRING ?? '').replace(
  /Database=[^;]+/i,
  `Database=${process.env.DELIGO_TEST_DB || 'LocalDeliveryMarketplace_Team_00_Test'}`,
);

export default defineConfig({
  test: {
    globalSetup: ['./test/global-setup.ts'],
    setupFiles: ['./test/setup.ts'],
    testTimeout: 20_000,
    hookTimeout: 30_000,
    fileParallelism: false, // tests share one seeded database
  },
});
