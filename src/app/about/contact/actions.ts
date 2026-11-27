"use server";

import { redirect } from "next/navigation";
import { execute } from "@/lib/db";

export async function sendContactMessage(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (!name || !email.includes("@") || message.length < 5) {
    redirect("/about/contact?error=1");
  }

  await execute("INSERT INTO contact_messages (name, email, message) VALUES (?, ?, ?)", [
    name,
    email,
    message,
  ]);
  redirect("/about/contact?sent=1");
}
