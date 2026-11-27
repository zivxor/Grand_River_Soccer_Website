"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { execute, isDuplicate, query } from "@/lib/db";
import { isSlug, optId, optText, slugify, text } from "@/lib/form";

const FORMATS = new Set(["5v5", "7v7", "11v11"]);
// /divisions/<division>/rules and /info/... are fixed pages, so leagues can't use those names
const RESERVED = new Set(["rules", "info"]);
const DAYS = new Set(["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]);

function readLeague(fd: FormData) {
  const divisionId = optId(fd, "division_id");
  const name = text(fd, "name");
  const slug = text(fd, "slug").toLowerCase() || slugify(name);
  const format = text(fd, "format");
  const day = text(fd, "day_of_week") || null;
  const tier = optText(fd, "tier");
  if (!divisionId) return { error: "division" } as const;
  if (!name) return { error: "name" } as const;
  if (!isSlug(slug)) return { error: "slug" } as const;
  if (RESERVED.has(slug)) return { error: "reserved" } as const;
  if (!FORMATS.has(format) || (day && !DAYS.has(day))) return { error: "format" } as const;
  return { divisionId, name, slug, format, day, tier } as const;
}

export async function createLeague(formData: FormData) {
  await requireAdmin();
  const f = readLeague(formData);
  if ("error" in f) redirect(`/admin/leagues?error=${f.error}`);

  let id = 0;
  try {
    const res = await execute(
      "INSERT INTO leagues (division_id, name, slug, format, day_of_week, tier) VALUES (?, ?, ?, ?, ?, ?)",
      [f.divisionId, f.name, f.slug, f.format, f.day, f.tier],
    );
    id = res.insertId;
  } catch (err) {
    if (!isDuplicate(err)) throw err;
  }
  redirect(id ? `/admin/leagues?done=created` : "/admin/leagues?error=taken");
}

export async function updateLeague(leagueId: number, formData: FormData) {
  await requireAdmin();
  const back = `/admin/leagues/${leagueId}`;
  const f = readLeague(formData);
  if ("error" in f) redirect(`${back}?error=${f.error}`);

  let taken = false;
  try {
    await execute(
      "UPDATE leagues SET division_id = ?, name = ?, slug = ?, format = ?, day_of_week = ?, tier = ? WHERE id = ?",
      [f.divisionId, f.name, f.slug, f.format, f.day, f.tier, leagueId],
    );
  } catch (err) {
    if (!isDuplicate(err)) throw err;
    taken = true;
  }
  redirect(taken ? `${back}?error=taken` : `${back}?done=saved`);
}

/** Retired leagues drop off the site and out of new seasons, but keep their history. */
export async function setLeagueActive(leagueId: number, active: boolean) {
  await requireAdmin();
  await execute("UPDATE leagues SET is_active = ? WHERE id = ?", [active, leagueId]);
  redirect(`/admin/leagues/${leagueId}?done=${active ? "restored" : "retired"}`);
}

export async function deleteLeague(leagueId: number) {
  await requireAdmin();
  const [{ n }] = await query<{ n: number }>("SELECT COUNT(*) AS n FROM league_seasons WHERE league_id = ?", [leagueId]);
  if (n > 0) redirect(`/admin/leagues/${leagueId}?error=has-seasons`);
  await execute("DELETE FROM leagues WHERE id = ?", [leagueId]);
  redirect("/admin/leagues?done=deleted");
}
