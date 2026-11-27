"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { execute } from "@/lib/db";
import { optText, optUrl, text } from "@/lib/form";

function readStaff(fd: FormData) {
  const name = text(fd, "name");
  const role = text(fd, "role");
  const email = optText(fd, "email");
  const photoUrl = optUrl(fd, "photo_url");
  const sortOrder = Number(fd.get("sort_order")) || 0;
  if (!name || !role) return { error: "required" } as const;
  if (email && !email.includes("@")) return { error: "email" } as const;
  if (photoUrl === undefined) return { error: "url" } as const;
  return { name, role, bio: optText(fd, "bio"), email, photoUrl, sortOrder } as const;
}

export async function createStaff(formData: FormData) {
  await requireAdmin();
  const f = readStaff(formData);
  if ("error" in f) redirect(`/admin/staff?error=${f.error}`);
  await execute(
    "INSERT INTO staff (name, role, bio, email, photo_url, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
    [f.name, f.role, f.bio, f.email, f.photoUrl, f.sortOrder],
  );
  redirect("/admin/staff?done=created");
}

export async function updateStaff(staffId: number, formData: FormData) {
  await requireAdmin();
  const f = readStaff(formData);
  if ("error" in f) redirect(`/admin/staff/${staffId}?error=${f.error}`);
  await execute(
    "UPDATE staff SET name = ?, role = ?, bio = ?, email = ?, photo_url = ?, sort_order = ? WHERE id = ?",
    [f.name, f.role, f.bio, f.email, f.photoUrl, f.sortOrder, staffId],
  );
  redirect("/admin/staff?done=saved");
}

export async function deleteStaff(staffId: number) {
  await requireAdmin();
  await execute("DELETE FROM staff WHERE id = ?", [staffId]);
  redirect("/admin/staff?done=deleted");
}
