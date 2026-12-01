// One shared connection pool. msnodesqlv8 lets us use Windows authentication
// (Trusted_Connection) so no database password is stored anywhere.
import sql from 'mssql/msnodesqlv8.js';
import { config } from '../config';

export { sql };

let poolPromise: Promise<sql.ConnectionPool> | null = null;

export function getPool(): Promise<sql.ConnectionPool> {
  if (!poolPromise) {
    const pool = new sql.ConnectionPool({
      connectionString: config.dbConnectionString,
      pool: { max: 10, min: 0, idleTimeoutMillis: 30_000 },
      // The database stores local time (GETDATE()). Without this the driver reads
      // DATETIME as UTC and every timestamp/ETA would be off by the UTC offset.
      options: { useUTC: false },
      // msnodesqlv8 reads everything (server, Windows auth) from connectionString;
      // the mssql typings still require `server`, hence the cast.
    } as unknown as sql.config);
    poolPromise = pool.connect().catch((err) => {
      poolPromise = null; // allow a retry on the next request
      throw err;
    });
  }
  return poolPromise;
}

export async function closePool() {
  if (poolPromise) {
    const pool = await poolPromise;
    poolPromise = null;
    await pool.close();
  }
}
