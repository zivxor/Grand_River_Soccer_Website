import Notice from "@/components/Notice";
import PageHeader from "@/components/PageHeader";
import { getGamesNeedingScores } from "@/lib/queries";
import { fmtDate, fmtTime } from "@/lib/format";
import { submitScore } from "./actions";

export const metadata = { title: "Submit Your Score" };

const ERRORS: Record<string, string> = {
  missing: "Please pick a game, enter both scores, and add your name and email.",
  game: "That game can't take a score right now. It may already be final.",
};

export default async function SubmitScorePage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string; error?: string }>;
}) {
  const [{ submitted, error }, games] = await Promise.all([searchParams, getGamesNeedingScores()]);

  // Group games by league for the dropdown
  const byLeague = new Map<string, typeof games>();
  for (const g of games) {
    const list = byLeague.get(g.league_name) ?? [];
    list.push(g);
    byLeague.set(g.league_name, list);
  }

  return (
    <>
      <PageHeader
        title="Submit Your Score"
        subtitle="Captains: send in your result after the game. It'll show in the standings once approved."
        crumbs={[{ label: "Home", href: "/" }, { label: "Submit Your Score" }]}
      />
      <div className="mx-auto max-w-2xl px-4 py-10">
        {submitted && <Notice kind="success">Thanks! Your score was sent for approval.</Notice>}
        {error && <Notice kind="error">{ERRORS[error] ?? "Something went wrong."}</Notice>}

        {games.length === 0 ? (
          <div className="card text-gray-600">
            No games are waiting for a score right now. Games show up here once they&apos;ve been played.
          </div>
        ) : (
          <form action={submitScore} className="card space-y-5">
            <div>
              <label className="label" htmlFor="game_id">Game</label>
              <select className="input" id="game_id" name="game_id" required defaultValue="">
                <option value="" disabled>Choose your game…</option>
                {[...byLeague.entries()].map(([league, list]) => (
                  <optgroup key={league} label={league}>
                    {list.map((g) => (
                      <option key={g.id} value={g.id}>
                        {fmtDate(g.starts_at)} {fmtTime(g.starts_at)}: {g.home_team} vs {g.away_team}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label" htmlFor="home_score">Home score (first team listed)</label>
                <input className="input" id="home_score" name="home_score" type="number" min={0} max={99} required />
              </div>
              <div>
                <label className="label" htmlFor="away_score">Away score (second team listed)</label>
                <input className="input" id="away_score" name="away_score" type="number" min={0} max={99} required />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="name">Your name</label>
                <input className="input" id="name" name="name" required />
              </div>
              <div>
                <label className="label" htmlFor="email">Your email</label>
                <input className="input" id="email" name="email" type="email" required />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="notes">Notes (optional)</label>
              <textarea className="input" id="notes" name="notes" placeholder="Forfeit, red cards, anything the league should know" />
            </div>

            <button className="btn w-full" type="submit">Submit score</button>
          </form>
        )}
      </div>
    </>
  );
}
