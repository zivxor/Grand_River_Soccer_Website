"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { execute, isDuplicate, query } from "@/lib/db";
import { isLockedSlug } from "@/lib/format";
import { optId, optUrl } from "@/lib/form";

const CATEGORIES = new Set(["about", "policy", "rules", "general", "division"]);

function readFields(formData: FormData) {
  return {
    slug: String(formData.get("slug") ?? "").trim().toLowerCase(),
    title: String(formData.get("title") ?? "").trim(),
    body: String(formData.get("body") ?? "").replace(/\r\n/g, "\n").trim(),
    category: String(formData.get("category")),
    divisionId: optId(formData, "division_id"),
    imageUrl: optUrl(formData, "image_url"),
    sortOrder: Number(formData.get("sort_order")) || 0,
  };
}

function validate(f: ReturnType<typeof readFields>) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f.slug)) return "slug";
  if (!f.title || !f.body) return "empty";
  if (!CATEGORIES.has(f.category)) return "category";
  if (f.category === "division" && !f.divisionId) return "division";
  if (f.imageUrl === undefined) return "image";
  return null;
}

/** Only division pages keep a division (the schema requires exactly that). */
const divisionFor = (f: ReturnType<typeof readFields>) => (f.category === "division" ? f.divisionId : null);

export async function createPage(formData: FormData) {
  await requireAdmin();
  const f = readFields(formData);
  const error = validate(f);
  if (error) redirect(`/admin/pages/new?error=${error}`);

  let id = 0;
  try {
    const res = await execute(
      "INSERT INTO pages (slug, title, body, category, division_id, image_url, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)",
      [f.slug, f.title, f.body, f.category, divisionFor(f), f.imageUrl, f.sortOrder],
    );
    id = res.insertId;
  } catch (err) {
    if (!isDuplicate(err)) throw err;
  }
  redirect(id ? `/admin/pages/${id}?done=created` : "/admin/pages/new?error=taken");
}

export async function updatePage(pageId: number, formData: FormData) {
  await requireAdmin();
  const back = `/admin/pages/${pageId}`;
  const f = readFields(formData);

  // Pages the site code looks up by slug keep their slug and category
  const [existing] = await query<{ slug: string; category: string }>(
    "SELECT slug, category FROM pages WHERE id = ?",
    [pageId],
  );
  if (!existing) redirect("/admin/pages");
  if (isLockedSlug(existing.slug)) {
    f.slug = existing.slug;
    f.category = existing.category;
  }

  const error = validate(f);
  if (error) redirect(`${back}?error=${error}`);

  let taken = false;
  try {
    await execute(
      "UPDATE pages SET slug = ?, title = ?, body = ?, category = ?, division_id = ?, image_url = ?, sort_order = ? WHERE id = ?",
      [f.slug, f.title, f.body, f.category, divisionFor(f), f.imageUrl, f.sortOrder, pageId],
    );
  } catch (err) {
    if (!isDuplicate(err)) throw err;
    taken = true;
  }
  redirect(taken ? `${back}?error=taken` : `${back}?done=saved`);
}
