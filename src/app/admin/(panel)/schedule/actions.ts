"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { execute, query } from "@/lib/db";
import { fromDateTimeInput } from "@/lib/format";

type Status = "scheduled" | "final" | "cancelled";

function toScore(v: FormDataEntryValue | null) {
  if (v === null || v === "") return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= 99 ? n : NaN;
}

/** Validate the shared game fields. Returns an error code or the clean values. */
async function readGameFields(leagueSeasonId: number, formData: FormData) {
  const home = Number(formData.get("home_team_id"));
  const away = Number(formData.get("away_team_id"));
  const startsAt = fromDateTimeInput(String(formData.get("starts_at") ?? ""));
  const venueId = Number(formData.get("venue_id")) || null;

  if (!home || !away) return { error: "teams" } as const;
  if (home === away) return { error: "same" } as const;
  if (!startsAt) return { error: "time" } as const;

  // Both teams must be in this league season (the database trigger checks this too)
  const teams = await query<{ id: number }>(
    "SELECT id FROM teams WHERE id IN (?, ?) AND league_season_id = ?",
    [home, away, leagueSeasonId],
  );
  if (teams.length !== 2) return { error: "teams" } as const;

  return { home, away, startsAt, venueId } as const;
}

export async function addGame(leagueSeasonId: number, formData: FormData) {
  await requireAdmin();
  const back = `/admin/schedule?league=${leagueSeasonId}`;
  const f = await readGameFields(leagueSeasonId, formData);
  if ("error" in f) redirect(`${back}&error=${f.error}`);

  await execute(
    "INSERT INTO games (home_team_id, away_team_id, starts_at, venue_id) VALUES (?, ?, ?, ?)",
    [f.home, f.away, f.startsAt, f.venueId],
  );
  redirect(`${back}&done=added`);
}

export async function updateGame(gameId: number, leagueSeasonId: number, formData: FormData) {
  await requireAdmin();
  const back = `/admin/schedule/${gameId}`;
  const f = await readGameFields(leagueSeasonId, formData);
  if ("error" in f) redirect(`${back}?error=${f.error}`);

  const raw = String(formData.get("status"));
  const status: Status = raw === "final" || raw === "cancelled" ? raw : "scheduled";
  const homeScore = toScore(formData.get("home_score"));
  const awayScore = toScore(formData.get("away_score"));
  if (Number.isNaN(homeScore) || Number.isNaN(awayScore)) redirect(`${back}?error=score`);
  if (status === "final" && (homeScore === null || awayScore === null)) redirect(`${back}?error=final`);

  await execute(
    `UPDATE games SET home_team_id = ?, away_team_id = ?, starts_at = ?, venue_id = ?,
       status = ?, home_score = ?, away_score = ?
     WHERE id = ?`,
    [f.home, f.away, f.startsAt, f.venueId, status, homeScore, awayScore, gameId],
  );
  redirect(`/admin/schedule?league=${leagueSeasonId}&done=saved`);
}

export async function deleteGame(gameId: number, leagueSeasonId: number) {
  await requireAdmin();
  await execute("DELETE FROM games WHERE id = ?", [gameId]);
  redirect(`/admin/schedule?league=${leagueSeasonId}&done=deleted`);
}
