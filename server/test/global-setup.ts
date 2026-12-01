// Tests run against a separate database (default ..._Team_00_Test). The dev database is
// never touched. Set DELIGO_TEST_DB to use another one (lets parallel work test independently).
// The database is rebuilt from the original script + seed + Team_128 helpers BEFORE EVERY
// TEST FILE (see setup.ts), so each file starts from the seed whatever order vitest picks.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

export const TEST_DB = process.env.DELIGO_TEST_DB || 'LocalDeliveryMarketplace_Team_00_Test';

export function resetTestDb() {
  const script = join(__dirname, '..', '..', 'sql', 'scripts', 'reset-db.ps1');
  const r = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, '-Database', TEST_DB], {
    encoding: 'utf8',
  });
  if (r.status !== 0) throw new Error(`Test database reset failed:\n${r.stdout}\n${r.stderr}`);
}

// Nothing to do once per run: setup.ts resets the database before each file.
export default function setup() {}
