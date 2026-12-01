// Data-access layer. The ONLY place that talks to SQL Server.
//  - execProc(): runs a Milestone 2 stored procedure and returns its return code.
//    Each call runs in its own transaction: committed when the procedure returns 0,
//    rolled back otherwise or if SQL throws. The Milestone 2 procedures do several
//    writes without BEGIN TRAN (Checkout_Cart does ~7), so this makes each one
//    all-or-nothing without changing the procedures.
//  - withTransaction(): several procedure calls that must succeed together
//    (e.g. change a cart quantity = Remove_From_Cart + Add_To_Cart).
//  - query(): reads from Milestone 2 / helper views and functions.
// Every value is sent as a typed parameter; SQL text is never built from user input.
import { getPool, sql } from './pool';
import type { ProcName } from './procedures';

type SqlType = sql.ISqlTypeFactory | sql.ISqlType;
export type Param = { type: SqlType; value: unknown };
export type Params = Record<string, Param>;

/** Typed parameter builders - keep call sites short and explicit. */
export const p = {
  int: (value: number | null | undefined): Param => ({ type: sql.Int, value: value ?? null }),
  bit: (value: boolean | null | undefined): Param => ({
    type: sql.Bit,
    value: value === null || value === undefined ? null : value,
  }),
  str: (value: string | null | undefined, length: number): Param => ({
    type: sql.VarChar(length),
    value: value === undefined || value === '' ? null : value,
  }),
  char: (value: string | null | undefined, length: number): Param => ({
    type: sql.Char(length),
    value: value === undefined || value === '' ? null : value,
  }),
  money: (value: number | null | undefined): Param => ({ type: sql.Decimal(10, 2), value: value ?? null }),
  date: (value: string | null | undefined): Param => ({ type: sql.Date, value: value ? value : null }),
  time: (value: string | null | undefined): Param => ({ type: sql.VarChar(8), value: value ? value : null }),
};

function bind(req: sql.Request, params: Params) {
  for (const [name, { type, value }] of Object.entries(params)) {
    req.input(name, type as sql.ISqlType, value);
  }
  return req;
}

export type ProcResult = { rc: number };
export type Tx = sql.Transaction;

/** Run a Milestone 2 stored procedure. Own transaction unless `tx` is given. */
export async function execProc(name: ProcName, params: Params = {}, tx?: Tx): Promise<ProcResult> {
  if (tx) {
    const result = await bind(new sql.Request(tx), params).execute(name);
    return { rc: Number(result.returnValue ?? 0) };
  }
  const pool = await getPool();
  const own = new sql.Transaction(pool);
  await own.begin();
  try {
    const result = await bind(new sql.Request(own), params).execute(name);
    const rc = Number(result.returnValue ?? 0);
    if (rc === 0) await own.commit();
    else await own.rollback();
    return { rc };
  } catch (err) {
    try {
      await own.rollback();
    } catch {
      /* already rolled back by SQL Server */
    }
    throw err;
  }
}

/** Run several calls atomically: commit if `fn` resolves, roll back if it throws. */
export async function withTransaction<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  const pool = await getPool();
  const tx = new sql.Transaction(pool);
  await tx.begin();
  try {
    const out = await fn(tx);
    await tx.commit();
    return out;
  } catch (err) {
    try {
      await tx.rollback();
    } catch {
      /* ignore */
    }
    throw err;
  }
}

/** Read rows from a view or table-valued function (parameterized). */
export async function query<T = Record<string, unknown>>(text: string, params: Params = {}): Promise<T[]> {
  const pool = await getPool();
  const result = await bind(pool.request(), params).query(text);
  return result.recordset as T[];
}

/** First row or null. */
export async function queryOne<T = Record<string, unknown>>(text: string, params: Params = {}): Promise<T | null> {
  const rows = await query<T>(text, params);
  return rows[0] ?? null;
}

/** Scalar from a scalar function: `SELECT dbo.fn(@a) AS v`. */
export async function scalar<T = unknown>(text: string, params: Params = {}): Promise<T | null> {
  const row = await queryOne<{ v: T }>(text, params);
  return row ? row.v : null;
}

/* ----------------------------------------------------------------- row shaping */

/** DECIMAL columns can arrive as strings; convert the named ones to numbers. */
export function nums<T extends Record<string, unknown>>(row: T, keys: (keyof T)[]): T {
  const out = { ...row };
  for (const k of keys) {
    const v = out[k];
    if (v !== null && v !== undefined && v !== '') (out as Record<string, unknown>)[k as string] = Number(v);
  }
  return out;
}

/** TIME columns arrive as a local Date (useUTC: false) or "HH:MM:SS"; return "HH:MM". */
export function hhmm(v: unknown): string | null {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return `${String(v.getHours()).padStart(2, '0')}:${String(v.getMinutes()).padStart(2, '0')}`;
  return String(v).slice(0, 5);
}

/** BIT columns -> boolean. */
export const bool = (v: unknown) => v === true || v === 1 || v === '1';
