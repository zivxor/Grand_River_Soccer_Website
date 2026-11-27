import mysql from "mysql2/promise";

// Reuse one pool across hot reloads in development
const globalForDb = globalThis as unknown as { pool?: mysql.Pool };

export const pool =
  globalForDb.pool ??
  mysql.createPool({
    host: process.env.DATABASE_HOST ?? "localhost",
    port: Number(process.env.DATABASE_PORT ?? 3306),
    user: process.env.DATABASE_USER ?? "root",
    password: process.env.DATABASE_PASSWORD ?? "",
    database: process.env.DATABASE_NAME ?? "grand_river_soccer",
    connectionLimit: 10,
    decimalNumbers: true, // SUM() etc. come back as numbers, not strings
    // DATE columns (season and tournament days) come back as "YYYY-MM-DD" strings.
    // As Date objects they'd be midnight in the server's timezone, which can show
    // as the day before once formatted in league time.
    dateStrings: ["DATE"],
  });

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
