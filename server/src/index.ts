import { createApp } from './app';
import { config } from './config';
import { closePool, getPool } from './db/pool';

const app = createApp();

getPool()
  .then(() => console.log('Connected to SQL Server.'))
  .catch((err) => console.error('Could not connect to SQL Server yet:', err.message));

const server = app.listen(config.port, () => {
  console.log(`DeliGo API listening on http://localhost:${config.port}`);
});

async function shutdown() {
  server.close();
  await closePool().catch(() => undefined);
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
