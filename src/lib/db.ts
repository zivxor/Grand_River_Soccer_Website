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
