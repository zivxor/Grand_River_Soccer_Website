import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getDashboardCounts } from "@/lib/admin-queries";

export const metadata = { title: "Dashboard" };

export default async function AdminDashboard() {
  const admin = await requireAdmin();
  const counts = await getDashboardCounts();

  const cards = [
    { href: "/admin/scores", n: counts.pending_scores, label: "score submissions to review" },
    { href: "/admin/schedule", n: counts.awaiting_scores, label: "played games with no final score" },
    { href: "/admin/registrations?status=pending", n: counts.new_registrations, label: "new registrations" },
    { href: "/admin/messages", n: counts.messages_week, label: "contact messages this week" },
    { href: "/admin/teams", n: counts.teams, label: "teams this season" },
  ];

  return (
    <>
      <h1 className="font-display text-3xl uppercase text-brand-dark">Hi, {admin.name}</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {cards.map((c) => (
          <Link key={c.href} href={c.href} className="card block transition hover:border-brand">
            <div className="font-display text-4xl text-brand-dark">{c.n}</div>
            <div className="mt-1 text-gray-600">{c.label}</div>
          </Link>
        ))}
      </div>
      <div className="mt-8 card">
        <h2 className="font-display text-xl uppercase text-brand-dark">Editing page text</h2>
        <p className="mt-2 text-gray-600">
          Mission, rules, policies, FAQ and the waiver are all under{" "}
          <Link href="/admin/pages" className="text-brand hover:underline">Page text</Link>.
        </p>
      </div>
    </>
  );
}
