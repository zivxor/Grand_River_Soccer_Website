import Link from "next/link";
import { notFound } from "next/navigation";
import GameList from "@/components/GameList";
import PageHeader from "@/components/PageHeader";
import { getLeague, getLeagueGames, getStandings } from "@/lib/queries";
import { fmtFee, leagueMeta } from "@/lib/format";

type Props = { params: Promise<{ division: string; league: string }> };

export async function generateMetadata({ params }: Props) {
  const { division, league } = await params;
  const l = await getLeague(division, league);
  return { title: l ? `${l.name} – ${l.division_name}` : "League" };
}

export default async function LeaguePage({ params }: Props) {
  const { division, league: leagueSlug } = await params;
  const league = await getLeague(division, leagueSlug);
  if (!league) notFound();

  const [standings, games] = await Promise.all([
    getStandings(league.id),
    getLeagueGames(league.id),
  ]);
  const results = games.filter((g) => g.status === "final").reverse();
  const upcoming = games.filter((g) => g.status !== "final");

  return (
    <>
      <PageHeader
        title={league.name}
        subtitle={[league.division_name, league.season_name, leagueMeta(league), league.venue_name]
          .filter(Boolean)
          .join(" · ")}
        crumbs={[
          { label: "Home", href: "/" },
          { label: `${league.division_name} Division`, href: `/divisions/${league.division_slug}` },
          { label: league.name },
        ]}
      />

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 lg:grid-cols-3">
        {/* Standings */}
        <section className="card overflow-x-auto lg:col-span-2">
          <h2 className="mb-4 font-display text-2xl uppercase text-brand-dark">Standings</h2>
          {standings.length === 0 ? (
            <p className="text-gray-500">Teams will appear here once registration closes.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-gray-500">
                  <th className="py-2 pr-2">#</th>
                  <th className="py-2 pr-2">Team</th>
                  {["GP", "W", "D", "L", "GF", "GA", "GD", "PTS"].map((h) => (
                    <th key={h} className="px-2 py-2 text-center">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {standings.map((row, i) => (
                  <tr key={row.team_id} className="border-b last:border-0 even:bg-gray-50">
                    <td className="py-2 pr-2 text-gray-500">{i + 1}</td>
                    <td className="py-2 pr-2 font-medium">{row.team_name}</td>
                    <td className="px-2 text-center">{row.gp}</td>
                    <td className="px-2 text-center">{row.w}</td>
                    <td className="px-2 text-center">{row.d}</td>
                    <td className="px-2 text-center">{row.l}</td>
                    <td className="px-2 text-center">{row.gf}</td>
                    <td className="px-2 text-center">{row.ga}</td>
                    <td className="px-2 text-center">{row.gd > 0 ? `+${row.gd}` : row.gd}</td>
                    <td className="px-2 text-center font-bold">{row.pts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="mt-3 text-xs text-gray-500">3 points for a win, 1 for a draw. Updates automatically when scores are approved.</p>
        </section>

        {/* Quick info */}
        <aside className="card space-y-3 self-start">
          <h2 className="font-display text-xl uppercase text-brand-dark">League info</h2>
          <p className="text-sm"><strong>Format:</strong> {league.format}</p>
          {league.day_of_week && <p className="text-sm"><strong>Night:</strong> {league.day_of_week}</p>}
          {league.tier && <p className="text-sm"><strong>Level:</strong> {league.tier}</p>}
          {fmtFee(league.fee_cents) && <p className="text-sm"><strong>Fee:</strong> {fmtFee(league.fee_cents)} per team</p>}
          <div className="flex flex-col gap-2 pt-2">
            <Link href={`/register?league=${league.id}`} className="btn-accent text-center">Register for this league</Link>
            <Link href="/submit-score" className="btn text-center">Submit a score</Link>
            <Link href={`/divisions/${league.division_slug}/rules`} className="text-center text-sm text-brand hover:underline">
              {league.division_name} rules
            </Link>
          </div>
        </aside>

        <section className="card lg:col-span-2">
          <h2 className="mb-2 font-display text-2xl uppercase text-brand-dark">Upcoming games</h2>
          <GameList games={upcoming} empty="Schedule coming soon." />
        </section>

        <section className="card lg:col-span-2">
          <h2 className="mb-2 font-display text-2xl uppercase text-brand-dark">Results</h2>
          <GameList games={results} empty="No results yet." />
        </section>
      </div>
    </>
  );
}
