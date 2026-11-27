import Link from "next/link";
import Notice from "@/components/Notice";
import LeagueFields, { LEAGUE_ERRORS } from "@/components/admin/LeagueFields";
import { requireAdmin } from "@/lib/auth";
import { getAllLeagues } from "@/lib/admin-queries";
import { getDivisions } from "@/lib/queries";
import { leagueMeta } from "@/lib/format";
import { createLeague } from "./actions";

export const metadata = { title: "Leagues" };

const DONE: Record<string, string> = {
  created: "League added. Add it to a season on the Seasons page so teams can register.",
  deleted: "League deleted.",
};

export default async function LeaguesPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; error?: string }>;
}) {
  await requireAdmin();
  const [{ done, error }, leagues, divisions] = await Promise.all([searchParams, getAllLeagues(), getDivisions()]);

  return (
    <>
      <h1 className="mb-2 font-display text-3xl uppercase text-brand-dark">Leagues</h1>
      <p className="mb-6 text-gray-600">
        A league is the same every season (division, format, night, tier). Fees, venues and team
        limits are set per season on the <Link href="/admin/seasons" className="text-brand hover:underline">Seasons</Link> page.
      </p>

      {done && DONE[done] && <Notice kind="success">{DONE[done]}</Notice>}
      {error && <Notice kind="error">{LEAGUE_ERRORS[error] ?? "Something went wrong."}</Notice>}

      {divisions.map((d) => {
        const list = leagues.filter((l) => l.division_id === d.id);
        return (
          <section key={d.id} className="mb-6">
            <h2 className="mb-2 font-display text-xl uppercase text-brand-dark">{d.name}</h2>
            {list.length === 0 ? (
              <div className="card text-gray-600">No leagues.</div>
            ) : (
              <div className="card divide-y divide-gray-100 p-0">
                {list.map((l) => (
                  <div key={l.id} className={`flex items-center justify-between gap-4 px-4 py-3 ${l.is_active ? "" : "text-gray-400"}`}>
                    <div>
                      <span className="font-medium">{l.name}</span>
                      <span className="ml-2 text-sm">{leagueMeta(l)}</span>
                      {!l.is_active && <span className="ml-2 rounded bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">Retired</span>}
                    </div>
                    <Link href={`/admin/leagues/${l.id}`} className="text-sm font-medium text-brand hover:underline">Edit</Link>
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      })}

      <form action={createLeague} className="card mt-8 space-y-4">
        <h2 className="font-display text-xl uppercase text-brand-dark">New league</h2>
        <LeagueFields divisions={divisions} />
        <button className="btn" type="submit">Add league</button>
      </form>
    </>
  );
}
