"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { execute, isDuplicate, query } from "@/lib/db";

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

export async function addTeam(leagueSeasonId: number, formData: FormData) {
  await requireAdmin();
  const back = `/admin/teams?league=${leagueSeasonId}`;
  const name = text(formData, "name");
  if (!name) redirect(`${back}&error=name`);

  let error = "";
  try {
    await execute("INSERT INTO teams (league_season_id, name) VALUES (?, ?)", [leagueSeasonId, name]);
  } catch (err) {
    if (!isDuplicate(err)) throw err;
    error = "taken";
  }
  redirect(error ? `${back}&error=${error}` : `${back}&done=added`);
}

export async function renameTeam(teamId: number, formData: FormData) {
  await requireAdmin();
  const back = `/admin/teams/${teamId}`;
  const name = text(formData, "name");
  if (!name) redirect(`${back}?error=name`);

  let error = "";
  try {
    await execute("UPDATE teams SET name = ? WHERE id = ?", [name, teamId]);
  } catch (err) {
    if (!isDuplicate(err)) throw err;
    error = "taken";
  }
  redirect(error ? `${back}?error=${error}` : `${back}?done=renamed`);
}

export async function deleteTeam(teamId: number, leagueSeasonId: number) {
  await requireAdmin();
  // Deleting a team would also delete its games (and change the standings), so
  // only teams with no games can go.
  const [{ n }] = await query<{ n: number }>(
    "SELECT COUNT(*) AS n FROM games WHERE ? IN (home_team_id, away_team_id)",
    [teamId],
  );
  if (n > 0) redirect(`/admin/teams/${teamId}?error=has-games`);

  let error = "";
  try {
    await execute("DELETE FROM teams WHERE id = ?", [teamId]);
  } catch (err) {
    if ((err as { code?: string })?.code !== "ER_ROW_IS_REFERENCED_2") throw err;
    error = "has-discipline";
  }
  redirect(error ? `/admin/teams/${teamId}?error=${error}` : `/admin/teams?league=${leagueSeasonId}&done=deleted`);
}

/** Add someone to the roster. An existing player with the same email is reused as-is. */
export async function addPlayer(teamId: number, formData: FormData) {
  await requireAdmin();
  const back = `/admin/teams/${teamId}`;
  const first = text(formData, "first_name");
  const last = text(formData, "last_name");
  const email = text(formData, "email").toLowerCase();
  const phone = text(formData, "phone") || null;
  const role = formData.get("role") === "captain" ? "captain" : "player";
  if (!first || !last || !email.includes("@")) redirect(`${back}?error=player`);

  // LAST_INSERT_ID(id) makes insertId the existing player's id when the email is taken
  const res = await execute(
    `INSERT INTO players (first_name, last_name, email, phone) VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id)`,
    [first, last, email, phone],
  );
  await execute(
    "INSERT INTO team_players (team_id, player_id, role) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE role = ?",
    [teamId, res.insertId, role, role],
  );
  redirect(`${back}?done=player`);
}

export async function setPlayerRole(teamId: number, playerId: number, role: "captain" | "player") {
  await requireAdmin();
  await execute("UPDATE team_players SET role = ? WHERE team_id = ? AND player_id = ?", [role, teamId, playerId]);
  redirect(`/admin/teams/${teamId}`);
}

export async function removePlayer(teamId: number, playerId: number) {
  await requireAdmin();
  await execute("DELETE FROM team_players WHERE team_id = ? AND player_id = ?", [teamId, playerId]);
  redirect(`/admin/teams/${teamId}?done=removed`);
}
