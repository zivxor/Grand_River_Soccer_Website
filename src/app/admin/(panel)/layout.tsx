import type { ReactNode } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { logout } from "../login/actions";

export const metadata = {
  title: { default: "Admin", template: "%s | Admin | Grand River Soccer Club" },
  robots: { index: false },
};

// Week-to-week work first, season setup and site content second
const NAV = [
  [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/scores", label: "Scores" },
    { href: "/admin/schedule", label: "Schedule" },
    { href: "/admin/teams", label: "Teams" },
    { href: "/admin/registrations", label: "Registrations" },
    { href: "/admin/discipline", label: "Discipline" },
    { href: "/admin/messages", label: "Messages" },
  ],
  [
    { href: "/admin/seasons", label: "Seasons" },
    { href: "/admin/leagues", label: "Leagues" },
    { href: "/admin/venues", label: "Venues" },
    { href: "/admin/tournaments", label: "Tournaments" },
    { href: "/admin/staff", label: "Staff" },
    { href: "/admin/pages", label: "Page text" },
  ],
];

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();

  return (
    <div>
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <nav className="space-y-1">
            {NAV.map((group, i) => (
              <div key={i} className="flex flex-wrap gap-1">
                {group.map((n) => (
                  <Link
                    key={n.href}
                    href={n.href}
                    className={`rounded-md px-3 py-1.5 hover:bg-brand-light hover:text-brand-dark ${
                      i === 0 ? "font-medium text-gray-800" : "text-sm text-gray-600"
                    }`}
                  >
                    {n.label}
                  </Link>
                ))}
              </div>
            ))}
          </nav>
          <form action={logout} className="flex items-center gap-3 text-sm text-gray-600">
            <span>{admin.name}</span>
            <button type="submit" className="font-medium text-brand hover:underline">Log out</button>
          </form>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-8">{children}</div>
    </div>
  );
}
