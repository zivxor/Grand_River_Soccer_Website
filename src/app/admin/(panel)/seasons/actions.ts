"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { execute, isDuplicate, query, transaction } from "@/lib/db";
import { dollarsToCents, isSlug, optDate, optId, optInt, slugify, text } from "@/lib/form";

function readSeason(fd: FormData) {
  const name = text(fd, "name");
  const slug = text(fd, "slug").toLowerCase() || slugify(name);
  const startsOn = optDate(fd, "starts_on");
  const endsOn = optDate(fd, "ends_on");
  if (!name) return { error: "name" } as const;
  if (!isSlug(slug)) return { error: "slug" } as const;
  if (startsOn === undefined || endsOn === undefined) return { error: "date" } as const;
  if (startsOn && endsOn && endsOn < startsOn) return { error: "order" } as const;
  return { name, slug, startsOn, endsOn } as const;
}

export async function createSeason(formData: FormData) {
  await requireAdmin();
  const f = readSeason(formData);
  if ("error" in f) redirect(`/admin/seasons?error=${f.error}`);
  const copyFrom = optId(formData, "copy_from");

  let id = 0;
  try {
    id = await transaction(async (conn) => {
      const [res] = await conn.query<import("mysql2").ResultSetHeader>(
        "INSERT INTO seasons (name, slug, starts_on, ends_on) VALUES (?, ?, ?, ?)",
        [f.name, f.slug, f.startsOn, f.endsOn],
      );
      // Run the same active leagues as an earlier season, with the same venue/fee/size
      if (copyFrom) {
        await conn.query(
          `INSERT INTO league_seasons (league_id, season_id, venue_id, fee_cents, max_teams)
           SELECT ls.league_id, ?, ls.venue_id, ls.fee_cents, ls.max_teams
           FROM league_seasons ls JOIN leagues l ON l.id = ls.league_id
           WHERE ls.season_id = ? AND l.is_active = 1`,
          [res.insertId, copyFrom],
        );
      }
      return res.insertId;
    });
  } catch (err) {
    if (!isDuplicate(err)) throw err;
  }
  redirect(id ? `/admin/seasons/${id}?done=created` : "/admin/seasons?error=taken");
}

export async function updateSeason(seasonId: number, formData: FormData) {
  await requireAdmin();
  const back = `/admin/seasons/${seasonId}`;
  const f = readSeason(formData);
  if ("error" in f) redirect(`${back}?error=${f.error}`);

  let taken = false;
  try {
    await execute("UPDATE seasons SET name = ?, slug = ?, starts_on = ?, ends_on = ? WHERE id = ?", [
      f.name,
      f.slug,
      f.startsOn,
      f.endsOn,
      seasonId,
    ]);
  } catch (err) {
    if (!isDuplicate(err)) throw err;
    taken = true;
  }
  redirect(taken ? `${back}?error=taken` : `${back}?done=saved`);
}

/** The public site shows the current season. Exactly one season is current. */
export async function makeCurrent(seasonId: number) {
  await requireAdmin();
  await execute("UPDATE seasons SET is_current = (id = ?)", [seasonId]);
  redirect(`/admin/seasons/${seasonId}?done=current`);
}

export async function setRegistrationOpen(seasonId: number, open: boolean) {
  await requireAdmin();
  await execute("UPDATE seasons SET registration_open = ? WHERE id = ?", [open, seasonId]);
  redirect(`/admin/seasons/${seasonId}?done=${open ? "reg-open" : "reg-closed"}`);
}

export async function deleteSeason(seasonId: number) {
  await requireAdmin();
  const [{ n }] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM league_seasons WHERE season_id = ?", [seasonId]);
  if (n > 0) redirect(`/admin/seasons/${seasonId}?error=has-leagues`);
  await execute("DELETE FROM seasons WHERE id = ? AND is_current = 0", [seasonId]);
  redirect("/admin/seasons?done=deleted");
}

/**
 * Save which leagues run this season. Each row in the form sends
 * run_<leagueId>, venue_<leagueId>, fee_<leagueId>, max_<leagueId>.
 * A league with teams or registrations can't be taken out of the season, since
 * that would delete its teams and games.
 */
export async function saveSeasonLeagues(seasonId: number, formData: FormData) {
  await requireAdmin();
  const back = `/admin/seasons/${seasonId}`;
  const leagueIds = formData.getAll("league_ids").map(Number).filter(Boolean);

  const existing = await query<{ id: number; league_id: number; used: number }>(
    `SELECT ls.id, ls.league_id,
       (SELECT COUNT(*) FROM teams t WHERE t.league_season_id = ls.id)
       + (SELECT COUNT(*) FROM registrations r WHERE r.league_season_id = ls.id) AS used
     FROM league_seasons ls WHERE ls.season_id = ?`,
    [seasonId],
  );
  const byLeague = new Map(existing.map((e) => [e.league_id, e]));

  type Row = { leagueId: number; venueId: number | null; fee: number | null; max: number | null };
  const keep: Row[] = [];
  const drop: number[] = [];
  for (const leagueId of leagueIds) {
    const runs = formData.get(`run_${leagueId}`) === "on";
    const current = byLeague.get(leagueId);
    if (runs) {
      const fee = dollarsToCents(formData, `fee_${leagueId}`);
      const max = optInt(formData, `max_${leagueId}`);
      if (Number.isNaN(fee) || Number.isNaN(max)) redirect(`${back}?error=numbers`);
      keep.push({ leagueId, venueId: optId(formData, `venue_${leagueId}`), fee, max });
    } else if (current) {
      if (current.used > 0) redirect(`${back}?error=in-use`);
      drop.push(current.id);
    }
  }

  await transaction(async (conn) => {
    for (const r of keep) {
      await conn.query(
        `INSERT INTO league_seasons (league_id, season_id, venue_id, fee_cents, max_teams)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE venue_id = ?, fee_cents = ?, max_teams = ?`,
        [r.leagueId, seasonId, r.venueId, r.fee, r.max, r.venueId, r.fee, r.max],
      );
    }
    if (drop.length) await conn.query("DELETE FROM league_seasons WHERE id IN (?)", [drop]);
  });
  redirect(`${back}?done=leagues`);
}
