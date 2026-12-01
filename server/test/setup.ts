import { afterAll, beforeAll } from 'vitest';
import { closePool } from '../src/db/pool';
import { resetTestDb } from './global-setup';

// Fresh seed data for every test file: files change data (suspend a business, deliver a
// parcel, place an order), and vitest may run the files in any order.
beforeAll(() => resetTestDb(), 180_000);

afterAll(async () => {
  await closePool();
});
