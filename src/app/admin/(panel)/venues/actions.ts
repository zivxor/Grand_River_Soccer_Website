"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { execute } from "@/lib/db";
import { optText, optUrl, text } from "@/lib/form";

function readVenue(fd: FormData) {
  const name = text(fd, "name");
  const address = optText(fd, "address");
  const mapUrl = optUrl(fd, "map_url");
  if (!name) return { error: "name" } as const;
  if (mapUrl === undefined) return { error: "url" } as const;
  return { name, address, mapUrl } as const;
}

export async function createVenue(formData: FormData) {
  await requireAdmin();
  const f = readVenue(formData);
  if ("error" in f) redirect(`/admin/venues?error=${f.error}`);
  await execute("INSERT INTO venues (name, address, map_url) VALUES (?, ?, ?)", [f.name, f.address, f.mapUrl]);
  redirect("/admin/venues?done=created");
}

export async function updateVenue(venueId: number, formData: FormData) {
  await requireAdmin();
  const f = readVenue(formData);
  if ("error" in f) redirect(`/admin/venues/${venueId}?error=${f.error}`);
  await execute("UPDATE venues SET name = ?, address = ?, map_url = ? WHERE id = ?", [f.name, f.address, f.mapUrl, venueId]);
  redirect("/admin/venues?done=saved");
}

/** Games, league seasons and tournaments at this venue are kept, with no venue set. */
export async function deleteVenue(venueId: number) {
  await requireAdmin();
  await execute("DELETE FROM venues WHERE id = ?", [venueId]);
  redirect("/admin/venues?done=deleted");
}
