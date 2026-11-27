"use server";

import { redirect } from "next/navigation";
import { execute, query } from "@/lib/db";

function toScore(v: FormDataEntryValue | null) {
  if (v === null || v === "") return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= 99 ? n : null;
}

export async function submitScore(formData: FormData) {
  const gameId = Number(formData.get("game_id"));
  const home = toScore(formData.get("home_score"));
  const away = toScore(formData.get("away_score"));
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const notes = String(formData.get("notes") ?? "").trim();

  if (!gameId || home === null || away === null || !name || !email.includes("@")) {
    redirect("/submit-score?error=missing");
  }

  const games = await query<{ id: number }>(
    "SELECT id FROM games WHERE id = ? AND status = 'scheduled'",
    [gameId],
  );
  if (games.length === 0) redirect("/submit-score?error=game");

  // Goes into a review queue; an admin approves it before it counts in standings.
  await execute(
    `INSERT INTO score_submissions
       (game_id, home_score, away_score, submitted_by_name, submitted_by_email, notes)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [gameId, home, away, name, email, notes || null],
  );

  redirect("/submit-score?submitted=1");
}
