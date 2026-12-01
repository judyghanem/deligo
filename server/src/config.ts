function need(name: string): string {
  const v = process.env[name];
  if (!v || !v.trim()) throw new Error(`Missing required environment variable ${name} (see server/.env.example).`);
  return v.trim();
}

const clientOrigin = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173';

/** Origins allowed to make state-changing requests. localhost, 127.0.0.1 and [::1]
 *  are the same machine, so in development all three loopback spellings of the
 *  client origin are accepted (opening the site via http://[::1]:5173 must work). */
function allowedOrigins(origin: string): Set<string> {
  const set = new Set(origin.split(',').map((o) => o.trim()).filter(Boolean));
  if (process.env.NODE_ENV !== 'production') {
    for (const o of [...set]) {
      const u = new URL(o);
      if (['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)) {
        for (const host of ['localhost', '127.0.0.1', '[::1]']) set.add(`${u.protocol}//${host}${u.port ? `:${u.port}` : ''}`);
      }
    }
  }
  return set;
}

/** Development only: the site opened from a phone on the same private network
 *  (10.x, 172.16-31.x, 192.168.x) on the client's port is the same app, not another website. */
export function isPrivateNetworkOrigin(origin: string): boolean {
  if (process.env.NODE_ENV === 'production') return false;
  try {
    const u = new URL(origin);
    const port = new URL(clientOrigin).port;
    if (u.protocol !== 'http:' || u.port !== port) return false;
    return /^(10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(u.hostname);
  } catch {
    return false;
  }
}

export const config = {
  port: Number(process.env.PORT ?? 4000),
  clientOrigin,
  allowedOrigins: allowedOrigins(clientOrigin),
  sessionSecret: need('SESSION_SECRET'),
  dbConnectionString: need('DB_CONNECTION_STRING'),
  isProd: process.env.NODE_ENV === 'production',
};
