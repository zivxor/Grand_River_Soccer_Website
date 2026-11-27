import Link from "next/link";
import { notFound } from "next/navigation";
import Notice from "@/components/Notice";
import ConfirmButton from "@/components/admin/ConfirmButton";
import GameFields, { GAME_ERRORS } from "@/components/admin/GameFields";
import { requireAdmin } from "@/lib/auth";
import { getGame, getTeamsForLeagueSeason, getVenues } from "@/lib/admin-queries";
import { toDateTimeInput } from "@/lib/format";
import { deleteGame, updateGame } from "../actions";

export const metadata = { title: "Edit game" };

export default async function EditGamePage({
  params,
  searchParams,
}: {
  params: Promise<{ gameId: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdmin();
  const [{ gameId }, { error }] = await Promise.all([params, searchParams]);
  const game = await getGame(Number(gameId));
  if (!game) notFound();

  const [teams, venues] = await Promise.all([getTeamsForLeagueSeason(game.league_season_id), getVenues()]);
  const back = `/admin/schedule?league=${game.league_season_id}`;

  return (
    <>
      <Link href={back} className="text-sm text-brand hover:underline">← Back to schedule</Link>
      <h1 className="mt-2 mb-6 font-display text-3xl uppercase text-brand-dark">
        {game.home_team} vs {game.away_team}
      </h1>
      {error && <Notice kind="error">{GAME_ERRORS[error] ?? "Something went wrong."}</Notice>}

      <form action={updateGame.bind(null, game.id, game.league_season_id)} className="card space-y-6">
        <GameFields
          teams={teams}
          venues={venues}
          defaults={{
            home: game.home_team_id,
            away: game.away_team_id,
            startsAt: toDateTimeInput(game.starts_at),
            venueId: game.venue_id,
          }}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="status">Status</label>
            <select className="input" id="status" name="status" defaultValue={game.status}>
              <option value="scheduled">Scheduled</option>
              <option value="final">Final (counts in standings)</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="home_score">Home score</label>
            <input className="input" id="home_score" name="home_score" type="number" min={0} max={99} defaultValue={game.home_score ?? ""} />
          </div>
          <div>
            <label className="label" htmlFor="away_score">Away score</label>
            <input className="input" id="away_score" name="away_score" type="number" min={0} max={99} defaultValue={game.away_score ?? ""} />
          </div>
        </div>
        <button className="btn" type="submit">Save game</button>
      </form>

      <form action={deleteGame.bind(null, game.id, game.league_season_id)} className="mt-6">
        <ConfirmButton message="Delete this game? Any score submissions for it are deleted too.">
          Delete this game
        </ConfirmButton>
      </form>
    </>
  );
}
