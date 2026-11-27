"use server";

import { redirect } from "next/navigation";
import { execute, query } from "@/lib/db";

export async function registerForLeague(formData: FormData) {
  const leagueId = Number(formData.get("league_id"));
  const type = formData.get("type") === "individual" ? "individual" : "team";
  const teamName = String(formData.get("team_name") ?? "").trim();
  const name = String(formData.get("contact_name") ?? "").trim();
  const email = String(formData.get("contact_email") ?? "").trim();
  const phone = String(formData.get("contact_phone") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();
  const waiver = formData.get("waiver") === "on";

  if (!leagueId || !name || !email.includes("@")) redirect("/register?error=missing");
  if (type === "team" && !teamName) redirect("/register?error=team");
  if (!waiver) redirect("/register?error=waiver");

  // Only accept leagues in a season that's open for registration
  const open = await query<{ id: number }>(
    `SELECT l.id FROM leagues l JOIN seasons s ON s.id = l.season_id
     WHERE l.id = ? AND l.is_active = 1 AND s.registration_open = 1`,
    [leagueId],
  );
  if (open.length === 0) redirect("/register?error=closed");

  await execute(
    `INSERT INTO registrations
       (league_id, type, team_name, contact_name, contact_email, contact_phone, notes, waiver_accepted_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
    [leagueId, type, type === "team" ? teamName : null, name, email, phone || null, notes || null],
  );

  redirect("/register?submitted=1");
}
