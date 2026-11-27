import type { Venue } from "@/lib/admin-queries";

type TeamOption = { id: number; name: string };

/** Team / time / venue inputs shared by the add-game and edit-game forms. */
export default function GameFields({
  teams,
  venues,
  defaults = {},
}: {
  teams: TeamOption[];
  venues: Venue[];
  defaults?: { home?: number; away?: number; startsAt?: string; venueId?: number | null };
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <label className="label" htmlFor="home_team_id">Home team</label>
        <select className="input" id="home_team_id" name="home_team_id" required defaultValue={defaults.home ?? ""}>
          <option value="" disabled>Choose…</option>
          {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="away_team_id">Away team</label>
        <select className="input" id="away_team_id" name="away_team_id" required defaultValue={defaults.away ?? ""}>
          <option value="" disabled>Choose…</option>
          {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="starts_at">Date &amp; time</label>
        <input className="input" id="starts_at" name="starts_at" type="datetime-local" required defaultValue={defaults.startsAt} />
      </div>
      <div>
        <label className="label" htmlFor="venue_id">Venue</label>
        <select className="input" id="venue_id" name="venue_id" defaultValue={defaults.venueId ?? ""}>
          <option value="">Not set</option>
          {venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
      </div>
    </div>
  );
}

export const GAME_ERRORS: Record<string, string> = {
  teams: "Pick two teams from this league.",
  same: "A team can't play itself.",
  time: "Enter a date and time.",
  score: "Scores must be whole numbers from 0 to 99.",
  final: "A final game needs both scores.",
};
