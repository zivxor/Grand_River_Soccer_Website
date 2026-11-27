import Link from "next/link";
import Notice from "@/components/Notice";
import { requireAdmin } from "@/lib/auth";
import { getSeasons } from "@/lib/admin-queries";
import { fmtDay } from "@/lib/format";
import { createSeason } from "./actions";
import { SEASON_ERRORS, SeasonFields } from "@/components/admin/SeasonFields";

export const metadata = { title: "Seasons" };

export default async function SeasonsPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; error?: string }>;
}) {
  await requireAdmin();
  const [{ done, error }, seasons] = await Promise.all([searchParams, getSeasons()]);

  return (
    <>
      <h1 className="mb-2 font-display text-3xl uppercase text-brand-dark">Seasons</h1>
      <p className="mb-6 text-gray-600">
        The public site shows the <strong>current</strong> season. To start a new season: create it,
        choose its leagues, open registration, then make it current when you want the site to switch.
      </p>

      {done === "deleted" && <Notice kind="success">Season deleted.</Notice>}
      {error && <Notice kind="error">{SEASON_ERRORS[error] ?? "Something went wrong."}</Notice>}

      <div className="card mb-8 overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">Season</th>
              <th className="px-4 py-3">Dates</th>
              <th className="px-4 py-3">Leagues</th>
              <th className="px-4 py-3">Teams</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {seasons.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-3 font-medium">{s.name}</td>
                <td className="px-4 py-3 text-gray-600">
                  {s.starts_on ? fmtDay(s.starts_on) : "—"}
                  {s.ends_on && ` – ${fmtDay(s.ends_on)}`}
                </td>
                <td className="px-4 py-3">{s.leagues}</td>
                <td className="px-4 py-3">{s.teams}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1 text-xs font-semibold">
                    {s.is_current ? <span className="rounded bg-brand-light px-2 py-0.5 text-brand-dark">Current</span> : null}
                    {s.registration_open ? <span className="rounded bg-amber-100 px-2 py-0.5 text-amber-800">Registration open</span> : null}
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/admin/seasons/${s.id}`} className="font-medium text-brand hover:underline">Manage</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <form action={createSeason} className="card space-y-4">
        <h2 className="font-display text-xl uppercase text-brand-dark">New season</h2>
        <SeasonFields />
        <div className="max-w-md">
          <label className="label" htmlFor="copy_from">Start with the leagues from</label>
          <select className="input" id="copy_from" name="copy_from" defaultValue={seasons[0]?.id ?? ""}>
            <option value="">No leagues (choose them after)</option>
            {seasons.map((s) => (
              <option key={s.id} value={s.id}>{s.name} (venues and fees too)</option>
            ))}
          </select>
        </div>
        <button className="btn" type="submit">Create season</button>
      </form>
    </>
  );
}
