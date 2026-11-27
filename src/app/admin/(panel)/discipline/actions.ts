"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { execute, query } from "@/lib/db";
import { optId, optInt, optText, text } from "@/lib/form";

const CARDS = new Set(["yellow", "blue", "red"]);

export async function addDisciplineRecord(leagueSeasonId: number, formData: FormData) {
  await requireAdmin();
  const back = `/admin/discipline?league=${leagueSeasonId}`;
  const playerId = optId(formData, "player_id");
  const teamId = optId(formData, "team_id");
  const gameId = optId(formData, "game_id");
  const card = text(formData, "card") || null;
  const suspended = optInt(formData, "games_suspended") ?? 0;
  const notes = optText(formData, "notes");

  // Against a player OR a team, never both (the schema enforces this too)
  if (Boolean(playerId) === Boolean(teamId)) redirect(`${back}&error=target`);
  if (card && !CARDS.has(card)) redirect(`${back}&error=card`);
  if (Number.isNaN(suspended) || suspended > 255) redirect(`${back}&error=suspended`);
  if (!card && !suspended && !notes) redirect(`${back}&error=empty`);

  if (gameId) {
    // The game must be in this league, and a player must have been on one of its teams:
    // that's how the record's team is worked out later.
    const ok = await query<{ id: number }>(
      `SELECT g.id FROM games g JOIN teams ht ON ht.id = g.home_team_id
       WHERE g.id = ? AND ht.league_season_id = ?
         AND (? IS NULL OR EXISTS (
               SELECT 1 FROM team_players tp
               WHERE tp.player_id = ? AND tp.team_id IN (g.home_team_id, g.away_team_id)))
         AND (? IS NULL OR ? IN (g.home_team_id, g.away_team_id))`,
      [gameId, leagueSeasonId, playerId, playerId, teamId, teamId],
    );
    if (ok.length === 0) redirect(`${back}&error=game`);
  }

  await execute(
    `INSERT INTO discipline_records (player_id, team_id, game_id, card, games_suspended, notes)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [playerId, teamId, gameId, card, suspended, notes],
  );
  redirect(`${back}&done=added`);
}

export async function deleteDisciplineRecord(recordId: number, back: string) {
  await requireAdmin();
  await execute("DELETE FROM discipline_records WHERE id = ?", [recordId]);
  redirect(back.startsWith("/admin/discipline") ? `${back}${back.includes("?") ? "&" : "?"}done=deleted` : "/admin/discipline");
}
