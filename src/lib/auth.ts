import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { execute, query } from "./db";

const COOKIE = "grs_admin";
const SESSION_DAYS = 14;

export type Admin = { id: number; email: string; name: string };

// The cookie holds a random token; the database only keeps its SHA-256.
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function startSession(adminId: number) {
  const token = randomBytes(32).toString("base64url");
  await execute(
    "INSERT INTO admin_sessions (token_hash, admin_id, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? DAY))",
    [hashToken(token), adminId, SESSION_DAYS],
  );
  await execute("DELETE FROM admin_sessions WHERE expires_at < NOW()");

  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await execute("DELETE FROM admin_sessions WHERE token_hash = ?", [hashToken(token)]);
  jar.delete(COOKIE);
}

/** The logged-in admin, or null. Cached so a page and its layout share one lookup. */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const rows = await query<Admin>(
    `SELECT a.id, a.email, a.name
     FROM admin_sessions s JOIN admins a ON a.id = s.admin_id
     WHERE s.token_hash = ? AND s.expires_at > NOW()`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
});

/**
 * Call at the top of EVERY admin page and server action. The layout check alone
 * isn't enough: server actions can be called directly, without the layout running.
 */
export async function requireAdmin() {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

// ---------- Password-guessing lockout ----------

const LOCKOUT_MINUTES = 15;
const MAX_FAILS_PER_EMAIL = 5; // stops guessing one admin's password
const MAX_FAILS_PER_IP = 20; // stops one machine trying many emails

/**
 * Best guess at the visitor's IP. x-forwarded-for is set by the host's proxy
 * (Vercel, nginx...). Without a proxy a client can fake it, which is why the
 * per-email limit is the one that really protects accounts.
 */
export async function clientIp() {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return (forwarded || h.get("x-real-ip") || "unknown").slice(0, 45);
}

export async function isLockedOut(email: string, ip: string) {
  const [r] = await query<{ by_email: number; by_ip: number }>(
    `SELECT
       (SELECT COUNT(*) FROM login_attempts
         WHERE email = ? AND attempted_at > NOW() - INTERVAL ? MINUTE) AS by_email,
       (SELECT COUNT(*) FROM login_attempts
         WHERE ip = ? AND attempted_at > NOW() - INTERVAL ? MINUTE) AS by_ip`,
    [email, LOCKOUT_MINUTES, ip, LOCKOUT_MINUTES],
  );
  return r.by_email >= MAX_FAILS_PER_EMAIL || r.by_ip >= MAX_FAILS_PER_IP;
}

export async function recordFailedLogin(email: string, ip: string) {
  await execute("INSERT INTO login_attempts (email, ip) VALUES (?, ?)", [email.slice(0, 255), ip]);
  await execute("DELETE FROM login_attempts WHERE attempted_at < NOW() - INTERVAL 1 DAY");
}

export async function clearFailedLogins(email: string) {
  await execute("DELETE FROM login_attempts WHERE email = ?", [email]);
}
