import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getRegistrations, type RegistrationStatus } from "@/lib/admin-queries";
import { getLeagues } from "@/lib/queries";
import { fmtDate, fmtFee } from "@/lib/format";
import { STATUS_STYLE } from "@/components/admin/registrationStatus";

export const metadata = { title: "Registrations" };

const STATUSES: RegistrationStatus[] = ["pending", "paid", "confirmed", "waitlist", "cancelled"];

export default async function RegistrationsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; league?: string }>;
}) {
  await requireAdmin();
  const { status: rawStatus, league } = await searchParams;
  const status = STATUSES.find((s) => s === rawStatus);
  const leagueSeasonId = Number(league) || undefined;
  const [registrations, leagues] = await Promise.all([
    getRegistrations({ status, leagueSeasonId }),
    getLeagues(),
  ]);

  return (
    <>
      <h1 className="mb-2 font-display text-3xl uppercase text-brand-dark">Registrations</h1>
      <p className="mb-6 text-gray-600">This season&apos;s sign-ups from the register page.</p>

      <form method="get" className="mb-6 flex flex-wrap items-end gap-3">
        <div>
          <label className="label" htmlFor="status">Status</label>
          <select className="input" id="status" name="status" defaultValue={status ?? ""}>
            <option value="">All</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="min-w-64">
          <label className="label" htmlFor="league">League</label>
          <select className="input" id="league" name="league" defaultValue={leagueSeasonId ?? ""}>
            <option value="">All leagues</option>
            {leagues.map((l) => <option key={l.id} value={l.id}>{l.division_name}: {l.name}</option>)}
          </select>
        </div>
        <button className="btn" type="submit">Filter</button>
      </form>

      {registrations.length === 0 ? (
        <div className="card text-gray-600">No registrations match.</div>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Received</th>
                <th className="px-4 py-3">League</th>
                <th className="px-4 py-3">Who</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Fee</th>
                <th className="px-4 py-3">Placed on</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {registrations.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-600">{fmtDate(r.created_at)}</td>
                  <td className="px-4 py-3">{r.league_name}</td>
                  <td className="px-4 py-3">
                    {r.type === "team" ? <strong>{r.team_name}</strong> : <span className="text-gray-500">Individual</span>}
                    <div className="text-gray-600">{r.contact_name}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[r.status]}`}>{r.status}</span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    {r.type !== "team" ? (
                      <span className="text-gray-400">—</span>
                    ) : r.paid_cents != null ? (
                      <span className="font-medium text-green-700">Paid {fmtFee(r.paid_cents)}</span>
                    ) : (
                      <span className="text-amber-700">Unpaid</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{r.placed_team_name ?? "—"}</td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/admin/registrations/${r.id}`} className="font-medium text-brand hover:underline">Open</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
