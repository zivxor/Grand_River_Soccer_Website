"use server";

import { randomBytes } from "node:crypto";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { emailPayLink } from "@/lib/payments";
import { execute, query } from "@/lib/db";

export async function registerForLeague(formData: FormData) {
  const leagueSeasonId = Number(formData.get("league_id")); // a league_seasons id
  const type = formData.get("type") === "individual" ? "individual" : "team";
  const teamName = String(formData.get("team_name") ?? "").trim();
  const name = String(formData.get("contact_name") ?? "").trim();
  const email = String(formData.get("contact_email") ?? "").trim();
  const phone = String(formData.get("contact_phone") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();
  const waiver = formData.get("waiver") === "on";

  if (!leagueSeasonId || !name || !email.includes("@")) redirect("/register?error=missing");
  if (type === "team" && !teamName) redirect("/register?error=team");
  if (!waiver) redirect("/register?error=waiver");

  // Only accept leagues in a season that's open for registration
  const open = await query<{ id: number }>(
    `SELECT ls.id FROM league_seasons ls
     JOIN leagues l ON l.id = ls.league_id
     JOIN seasons s ON s.id = ls.season_id
     WHERE ls.id = ? AND l.is_active = 1 AND s.registration_open = 1`,
    [leagueSeasonId],
  );
  if (open.length === 0) redirect("/register?error=closed");

  // Teams get a private pay link for the team fee; individuals don't pay online
  const payToken = type === "team" ? randomBytes(24).toString("base64url") : null;

  const res = await execute(
    `INSERT INTO registrations
       (league_season_id, type, team_name, contact_name, contact_email, contact_phone, notes, waiver_accepted_at, pay_token)
     VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), ?)`,
    [leagueSeasonId, type, type === "team" ? teamName : null, name, email, phone || null, notes || null, payToken],
  );

  // Email the pay link after the response is sent, so a slow mail server doesn't hold up the page
  if (payToken) after(() => emailPayLink(res.insertId));

  redirect(payToken ? `/pay/${payToken}?new=1` : "/register?submitted=1");
}
