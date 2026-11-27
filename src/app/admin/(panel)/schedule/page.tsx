import Link from "next/link";
import Notice from "@/components/Notice";
import GameFields, { GAME_ERRORS } from "@/components/admin/GameFields";
import LeaguePicker from "@/components/admin/LeaguePicker";
import { requireAdmin } from "@/lib/auth";
import { getGamesForLeagueSeason, getTeamsForLeagueSeason, getVenues } from "@/lib/admin-queries";
import { getLeagues } from "@/lib/queries";
import { fmtDate, fmtTime } from "@/lib/format";
import { addGame } from "./actions";

export const metadata = { title: "Schedule" };

const DONE: Record<string, string> = {
  added: "Game added.",
  saved: "Game saved.",
  deleted: "Game deleted.",
};

export default async function SchedulePage({
  searchParams,
}: {
  searchParams: Promise<{ league?: string; done?: string; error?: string }>;
}) {
  await requireAdmin();
  const [{ league, done, error }, leagues] = await Promise.all([searchParams, getLeagues()]);
  const current = leagues.find((l) => l.id === Number(league));

  const [games, teams, venues] = current
    ? await Promise.all([
        getGamesForLeagueSeason(current.id),
        getTeamsForLeagueSeason(current.id),
        getVenues(),
      ])
    : [[], [], []];
  const now = Date.now();

  return (
    <>
      <h1 className="mb-6 font-display text-3xl uppercase text-brand-dark">Schedule</h1>
      <LeaguePicker leagues={leagues} selected={current?.id} action="/admin/schedule" />

      {done && DONE[done] && <Notice kind="success">{DONE[done]}</Notice>}
      {error && <Notice kind="error">{GAME_ERRORS[error] ?? "Something went wrong."}</Notice>}

      {!current ? (
        <div className="card text-gray-600">Choose a league to see and edit its games.</div>
      ) : teams.length < 2 ? (
        <div className="card text-gray-600">
          This league needs at least two teams before you can schedule games.{" "}
          <Link href={`/admin/teams?league=${current.id}`} className="text-brand hover:underline">Add teams</Link>
        </div>
      ) : (
        <>
          <form action={addGame.bind(null, current.id)} className="card mb-8 space-y-4">
            <h2 className="font-display text-xl uppercase text-brand-dark">Add a game</h2>
            <GameFields teams={teams} venues={venues} />
            <button className="btn" type="submit">Add game</button>
          </form>

          {games.length === 0 ? (
            <div className="card text-gray-600">No games scheduled yet.</div>
          ) : (
            <div className="card overflow-x-auto p-0">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3">When</th>
                    <th className="px-4 py-3">Game</th>
                    <th className="px-4 py-3">Result</th>
                    <th className="px-4 py-3">Venue</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {games.map((g) => {
                    const needsScore = g.status === "scheduled" && new Date(g.starts_at).getTime() < now;
                    return (
                      <tr key={g.id} className={needsScore ? "bg-amber-50" : undefined}>
                        <td className="whitespace-nowrap px-4 py-3">{fmtDate(g.starts_at)} {fmtTime(g.starts_at)}</td>
                        <td className="px-4 py-3">{g.home_team} vs {g.away_team}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {g.status === "final" ? (
                            <strong>{g.home_score}–{g.away_score}</strong>
                          ) : g.status === "cancelled" ? (
                            <span className="text-gray-500">Cancelled</span>
                          ) : needsScore ? (
                            <span className="font-medium text-amber-800">Needs score</span>
                          ) : (
                            <span className="text-gray-500">Upcoming</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-gray-600">{g.venue_name ?? "—"}</td>
                        <td className="px-4 py-3 text-right">
                          <Link href={`/admin/schedule/${g.id}`} className="font-medium text-brand hover:underline">Edit</Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}
