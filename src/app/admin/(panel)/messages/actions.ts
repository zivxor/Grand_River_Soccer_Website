"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { execute } from "@/lib/db";

export async function deleteMessage(messageId: number) {
  await requireAdmin();
  await execute("DELETE FROM contact_messages WHERE id = ?", [messageId]);
  redirect("/admin/messages?done=deleted");
}
