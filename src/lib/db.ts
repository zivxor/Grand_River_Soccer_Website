import mysql from "mysql2/promise";

/**
 * TLS for hosted databases. DATABASE_SSL_CA is the provider's CA certificate
 * (PEM text, or the PEM base64-encoded so it fits on one line). DATABASE_SSL=true
 * uses the system's trusted CAs instead. Neither set = no TLS (local MySQL).
 */
function sslOptions() {
  const ca = process.env.DATABASE_SSL_CA?.trim();
  if (ca) {
    const pem = ca.includes("BEGIN CERTIFICATE") ? ca.replace(/\\n/g, "\n") : Buffer.from(ca, "base64").toString();
    return { ca: pem, rejectUnauthorized: true };
  }
  if (process.env.DATABASE_SSL === "true") return { rejectUnauthorized: true };
  return undefined;
}

function createPool() {
  const p = mysql.createPool({
    host: process.env.DATABASE_HOST ?? "localhost",
    port: Number(process.env.DATABASE_PORT ?? 3306),
    user: process.env.DATABASE_USER ?? "root",
    password: process.env.DATABASE_PASSWORD ?? "",
    database: process.env.DATABASE_NAME ?? "grand_river_soccer",
    ssl: sslOptions(),
    // Each serverless instance gets its own pool, so keep it small in production
    // to stay under the hosted database's connection limit.
    connectionLimit: Number(process.env.DATABASE_POOL_SIZE ?? (process.env.NODE_ENV === "production" ? 3 : 10)),
    decimalNumbers: true, // SUM() etc. come back as numbers, not strings
    // DATE columns (season and tournament days) come back as "YYYY-MM-DD" strings.
    // As Date objects they'd be midnight in the server's timezone, which can show
    // as the day before once formatted in league time.
    dateStrings: ["DATE"],
    // All DATETIME/TIMESTAMP values are stored in UTC, whatever timezone the web
    // server or database runs in (Vercel and hosted MySQL use UTC; a laptop may not).
    // Pages convert to league time (America/Toronto) for display.
    timezone: "Z",
  });
  // Make NOW() and CURRENT_TIMESTAMP in SQL agree with the UTC values above
  p.pool.on("connection", (conn) => {
    conn.query("SET time_zone = '+00:00'");
  });
  return p;
}

// Reuse one pool across hot reloads in development
const globalForDb = globalThis as unknown as { pool?: mysql.Pool };

export const pool = globalForDb.pool ?? createPool();

if (process.env.NODE_ENV !== "production") globalForDb.pool = pool;

/** Run a SELECT and get typed rows back. Always pass user input through `params`. */
export async function query<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  const [rows] = await pool.query(sql, params);
  return rows as unknown as T[];
}

/** Run an INSERT / UPDATE / DELETE. */
export async function execute(sql: string, params: unknown[] = []) {
  const [result] = await pool.query<mysql.ResultSetHeader>(sql, params);
  return result;
}

/** Run several statements that must all succeed or all be undone. */
export async function transaction<T>(fn: (conn: mysql.PoolConnection) => Promise<T>) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/** True if a query failed because it broke a UNIQUE key. */
export function isDuplicate(err: unknown) {
  return (err as { code?: string })?.code === "ER_DUP_ENTRY";
}
