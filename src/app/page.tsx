import Link from "next/link";
import GameList from "@/components/GameList";
import { getCurrentSeason, getDivisions, getLeagues, getUpcomingGames } from "@/lib/queries";

export default async function HomePage() {
  const [season, divisions, leagues, upcoming] = await Promise.all([
    getCurrentSeason(),
    getDivisions(),
    getLeagues(),
    getUpcomingGames(7, 8),
  ]);

  return (
    <>
      {/* Hero */}
      <section className="bg-gradient-to-br from-brand-dark to-brand text-white">
        <div className="mx-auto max-w-6xl px-4 py-20 text-center">
          {season && (
            <p className="mb-3 font-semibold uppercase tracking-widest text-accent">
              {season.name} season
            </p>
          )}
          <h1 className="font-display text-5xl uppercase leading-tight sm:text-6xl">
            {season?.registration_open ? "Registration is now open" : "Get in the game"}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-white/85">
            Self-officiated indoor soccer for women&apos;s, men&apos;s and co-ed teams.
            5v5 and 7v7, six nights a week.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link href="/register" className="btn-accent text-lg">
              Register now
            </Link>
            <a
              href="#leagues"
              className="inline-block rounded-md border border-white/60 px-5 py-2.5 text-lg font-semibold hover:bg-white/10"
            >
              Find your league
            </a>
          </div>
        </div>
      </section>

      {/* Divisions */}
      <section id="leagues" className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="mb-8 text-center font-display text-3xl uppercase text-brand-dark">
          Our divisions
        </h2>
        <div className="grid gap-6 md:grid-cols-3">
          {divisions.map((d) => {
            const dl = leagues.filter((l) => l.division_id === d.id);
            return (
              <div key={d.id} className="card flex flex-col">
                <h3 className="font-display text-2xl uppercase text-brand">{d.name}</h3>
                {d.description && <p className="mt-2 text-gray-600">{d.description}</p>}
                <ul className="mt-4 flex-1 space-y-1 text-sm">
                  {dl.map((l) => (
                    <li key={l.id}>
                      <Link
                        href={`/divisions/${d.slug}/${l.slug}`}
                        className="text-gray-800 hover:text-brand hover:underline"
                      >
                        {l.name}
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link href={`/divisions/${d.slug}`} className="btn mt-6 text-center">
                  View {d.name} leagues
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* This week */}
      <section className="mx-auto max-w-6xl px-4">
        <div className="card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-2xl uppercase text-brand-dark">This week&apos;s games</h2>
            <Link href="/submit-score" className="text-sm font-semibold text-brand hover:underline">
              Submit a score →
            </Link>
          </div>
          <GameList games={upcoming} showLeague empty="No games scheduled in the next 7 days." />
        </div>
      </section>
    </>
  );
}
