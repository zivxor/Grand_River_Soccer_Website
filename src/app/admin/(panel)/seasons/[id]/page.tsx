import Link from "next/link";
import { notFound } from "next/navigation";
import Notice from "@/components/Notice";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { requireAdmin } from "@/lib/auth";
import { getSeason, getSeasonLeagues, getVenues } from "@/lib/admin-queries";
import { leagueMeta } from "@/lib/format";
import { deleteSeason, makeCurrent, saveSeasonLeagues, setRegistrationOpen, updateSeason } from "../actions";
import { SEASON_ERRORS, SeasonFields } from "@/components/admin/SeasonFields";

export const metadata = { title: "Season" };

const DONE: Record<string, string> = {
  created: "Season created. Now check which leagues run in it.",
  saved: "Season saved.",
  current: "This is now the current season. The public site shows it.",
  "reg-open": "Registration is open.",
  "reg-closed": "Registration is closed.",
  leagues: "Leagues saved.",
};

export default async function SeasonPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ done?: string; error?: string }>;
}) {
  await requireAdmin();
  const [{ id }, { done, error }] = await Promise.all([params, searchParams]);
  const season = await getSeason(Number(id));
  if (!season) notFound();
  const [rows, venues] = await Promise.all([getSeasonLeagues(season.id), getVenues()]);

  return (
    <>
      <Link href="/admin/seasons" className="text-sm text-brand hover:underline">← All seasons</Link>
      <h1 className="mt-2 mb-6 font-display text-3xl uppercase text-brand-dark">{season.name}</h1>

      {done && DONE[done] && <Notice kind="success">{DONE[done]}</Notice>}
      {error && <Notice kind="error">{SEASON_ERRORS[error] ?? "Something went wrong."}</Notice>}

      <div className="mb-8 grid gap-4 sm:grid-cols-2">
        <div className="card">
          <h2 className="font-semibold">Shown on the site</h2>
          {season.is_current ? (
            <p className="mt-2 text-gray-600">This is the current season.</p>
          ) : (
            <form action={makeCurrent.bind(null, season.id)} className="mt-2">
              <p className="mb-3 text-gray-600">The site is showing a different season.</p>
              <ConfirmButton message={`Switch the public site to ${season.name}?`} className="btn">
                Make this the current season
              </ConfirmButton>
            </form>
          )}
        </div>
        <div className="card">
          <h2 className="font-semibold">Registration</h2>
          <form action={setRegistrationOpen.bind(null, season.id, !season.registration_open)} className="mt-2">
            <p className="mb-3 text-gray-600">
              {season.registration_open ? "Open." : "Closed."}
              {!season.is_current && " (The register page only offers the current season's leagues.)"}
            </p>
            <button className="btn" type="submit">{season.registration_open ? "Close registration" : "Open registration"}</button>
          </form>
        </div>
      </div>

      <h2 className="mb-3 font-display text-xl uppercase text-brand-dark">Leagues this season</h2>
      <form action={saveSeasonLeagues.bind(null, season.id)} className="card mb-8 overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">Runs</th>
              <th className="px-4 py-3">League</th>
              <th className="px-4 py-3">Venue</th>
              <th className="px-4 py-3">Team fee ($)</th>
              <th className="px-4 py-3">Max teams</th>
              <th className="px-4 py-3">Teams / regs</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((r) => {
              const locked = r.teams + r.registrations > 0;
              return (
                <tr key={r.league_id} className={r.league_season_id ? undefined : "text-gray-500"}>
                  <td className="px-4 py-2">
                    <input type="hidden" name="league_ids" value={r.league_id} />
                    {/* A league with teams stays in: a disabled box isn't sent, so send a hidden one */}
                    {locked && <input type="hidden" name={`run_${r.league_id}`} value="on" />}
                    <input
                      type="checkbox"
                      name={`run_${r.league_id}`}
                      defaultChecked={Boolean(r.league_season_id)}
                      disabled={locked}
                      title={locked ? "Has teams or registrations" : undefined}
                      className="h-4 w-4"
                    />
                  </td>
                  <td className="px-4 py-2">
                    <div className="font-medium text-gray-900">{r.league_name}</div>
                    <div className="text-xs text-gray-500">
                      {r.division_name} · {leagueMeta(r)}{!r.is_active && " · retired"}
                    </div>
                  </td>
                  <td className="px-4 py-2">
                    <select className="input py-1" name={`venue_${r.league_id}`} defaultValue={r.venue_id ?? ""}>
                      <option value="">Not set</option>
                      {venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-2">
                    <input className="input w-28 py-1" name={`fee_${r.league_id}`} inputMode="decimal"
                      defaultValue={r.fee_cents == null ? "" : (r.fee_cents / 100).toFixed(2)} />
                  </td>
                  <td className="px-4 py-2">
                    <input className="input w-20 py-1" name={`max_${r.league_id}`} type="number" min={0} defaultValue={r.max_teams ?? ""} />
                  </td>
                  <td className="px-4 py-2 text-gray-600">{r.teams} / {r.registrations}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="border-t border-gray-100 p-4">
          <button className="btn" type="submit">Save leagues</button>
          <span className="ml-3 text-sm text-gray-500">
            New leagues are added on the <Link href="/admin/leagues" className="text-brand hover:underline">Leagues</Link> page.
          </span>
        </div>
      </form>

      <h2 className="mb-3 font-display text-xl uppercase text-brand-dark">Season details</h2>
      <form action={updateSeason.bind(null, season.id)} className="card mb-6 space-y-4">
        <SeasonFields season={season} />
        <button className="btn" type="submit">Save details</button>
      </form>

      {!season.is_current && (
        <form action={deleteSeason.bind(null, season.id)}>
          <ConfirmButton message={`Delete ${season.name}?`}>Delete this season</ConfirmButton>
        </form>
      )}
    </>
  );
}
