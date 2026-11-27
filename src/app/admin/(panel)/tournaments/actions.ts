"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { execute, isDuplicate } from "@/lib/db";
import { isSlug, optDate, optId, optText, optUrl, slugify, text } from "@/lib/form";

function readTournament(fd: FormData) {
  const name = text(fd, "name");
  const slug = text(fd, "slug").toLowerCase() || slugify(name);
  const startsOn = optDate(fd, "starts_on");
  const endsOn = optDate(fd, "ends_on");
  const registrationUrl = optUrl(fd, "registration_url");
  if (!name) return { error: "name" } as const;
  if (!isSlug(slug)) return { error: "slug" } as const;
  if (startsOn === undefined || endsOn === undefined) return { error: "date" } as const;
  if (startsOn && endsOn && endsOn < startsOn) return { error: "order" } as const;
  if (registrationUrl === undefined) return { error: "url" } as const;
  return {
    name,
    slug,
    startsOn,
    endsOn,
    venueId: optId(fd, "venue_id"),
    description: optText(fd, "description"),
    registrationUrl,
    published: fd.get("is_published") === "on",
  } as const;
}

export async function createTournament(formData: FormData) {
  await requireAdmin();
  const f = readTournament(formData);
  if ("error" in f) redirect(`/admin/tournaments?error=${f.error}`);

  let ok = false;
  try {
    await execute(
      `INSERT INTO tournaments (name, slug, starts_on, ends_on, venue_id, description, registration_url, is_published)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [f.name, f.slug, f.startsOn, f.endsOn, f.venueId, f.description, f.registrationUrl, f.published],
    );
    ok = true;
  } catch (err) {
    if (!isDuplicate(err)) throw err;
  }
  redirect(ok ? "/admin/tournaments?done=created" : "/admin/tournaments?error=taken");
}

export async function updateTournament(tournamentId: number, formData: FormData) {
  await requireAdmin();
  const back = `/admin/tournaments/${tournamentId}`;
  const f = readTournament(formData);
  if ("error" in f) redirect(`${back}?error=${f.error}`);

  let ok = false;
  try {
    await execute(
      `UPDATE tournaments SET name = ?, slug = ?, starts_on = ?, ends_on = ?, venue_id = ?,
         description = ?, registration_url = ?, is_published = ?
       WHERE id = ?`,
      [f.name, f.slug, f.startsOn, f.endsOn, f.venueId, f.description, f.registrationUrl, f.published, tournamentId],
    );
    ok = true;
  } catch (err) {
    if (!isDuplicate(err)) throw err;
  }
  redirect(ok ? "/admin/tournaments?done=saved" : `${back}?error=taken`);
}

export async function deleteTournament(tournamentId: number) {
  await requireAdmin();
  await execute("DELETE FROM tournaments WHERE id = ?", [tournamentId]);
  redirect("/admin/tournaments?done=deleted");
}
