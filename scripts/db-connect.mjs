// Database connection settings for the command-line scripts, read from the same
// DATABASE_* variables the site uses. Keep the TLS logic in step with src/lib/db.ts.

export function connectionOptions(extra = {}) {
  return {
    host: process.env.DATABASE_HOST ?? "localhost",
    port: Number(process.env.DATABASE_PORT ?? 3306),
    user: process.env.DATABASE_USER ?? "root",
    password: process.env.DATABASE_PASSWORD ?? "",
    ssl: sslOptions(),
    timezone: "Z",
    ...extra,
  };
}

function sslOptions() {
  const ca = process.env.DATABASE_SSL_CA?.trim();
  if (ca) {
    const pem = ca.includes("BEGIN CERTIFICATE") ? ca.replace(/\\n/g, "\n") : Buffer.from(ca, "base64").toString();
    return { ca: pem, rejectUnauthorized: true };
  }
  if (process.env.DATABASE_SSL === "true") return { rejectUnauthorized: true };
  return undefined;
}

export const databaseName = () => process.env.DATABASE_NAME ?? "grand_river_soccer";

export const isLocalHost = () => ["localhost", "127.0.0.1", "::1"].includes(process.env.DATABASE_HOST ?? "localhost");
