"use server";

import { redirect } from "next/navigation";
import { query } from "@/lib/db";
import {
  clearFailedLogins,
  clientIp,
  endSession,
  isLockedOut,
  recordFailedLogin,
  startSession,
} from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";

// Checked against when the email doesn't exist, so a wrong email takes as long
// as a wrong password and the response time doesn't reveal which emails are admins.
const dummyHash = hashPassword("not-a-real-password");

export async function login(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const ip = await clientIp();

  if (await isLockedOut(email, ip)) redirect("/admin/login?error=locked");

  const rows = await query<{ id: number; password_hash: string }>(
    "SELECT id, password_hash FROM admins WHERE email = ?",
    [email],
  );
  const admin = rows[0];
  const ok = await verifyPassword(password, admin?.password_hash ?? (await dummyHash));
  if (!admin || !ok) {
    await recordFailedLogin(email, ip);
    redirect("/admin/login?error=1");
  }

  await clearFailedLogins(email);
  await startSession(admin.id);
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login?out=1");
}
