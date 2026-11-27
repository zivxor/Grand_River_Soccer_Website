import Link from "next/link";
import type { Game } from "@/lib/types";
import { fmtDate, fmtTime } from "@/lib/format";

export default function GameList({
  games,
  showLeague = false,
  empty = "No games to show.",
}: {
  games: Game[];
  showLeague?: boolean;
  empty?: string;
}) {
  if (games.length === 0) return <p className="text-gray-500">{empty}</p>;

  return (
    <ul className="divide-y divide-gray-100">
      {games.map((g) => (
        <li key={g.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
          <div className="w-32 shrink-0 text-sm text-gray-500">
            {fmtDate(g.starts_at)}
            <br />
            {fmtTime(g.starts_at)}
          </div>
          <div className="flex-1 font-medium">
            {g.home_team}{" "}
            {g.status === "final" ? (
              <span className="mx-1 rounded bg-gray-900 px-2 py-0.5 font-mono text-white">
                {g.home_score} – {g.away_score}
              </span>
            ) : (
              <span className="mx-1 text-gray-400">vs</span>
            )}{" "}
            {g.away_team}
            {g.status === "cancelled" && (
              <span className="ml-2 text-sm text-red-600">Cancelled</span>
            )}
          </div>
          {showLeague && (
            <Link
              href={`/divisions/${g.division_slug}/${g.league_slug}`}
              className="text-sm text-brand hover:underline"
            >
              {g.league_name}
            </Link>
          )}
          {g.venue_name && <div className="text-sm text-gray-500">{g.venue_name}</div>}
        </li>
      ))}
    </ul>
  );
}
