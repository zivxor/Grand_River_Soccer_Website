import Notice from "@/components/Notice";
import ConfirmButton from "@/components/admin/ConfirmButton";
import LeaguePicker from "@/components/admin/LeaguePicker";
import { requireAdmin } from "@/lib/auth";
import {
  getDisciplineRecords,
  getGamesForLeagueSeason,
  getLeaguePlayers,
  getTeamsForLeagueSeason,
} from "@/lib/admin-queries";
import { getLeagues } from "@/lib/queries";
import { fmtDate, fmtTime } from "@/lib/format";
import { addDisciplineRecord, deleteDisciplineRecord } from "./actions";

export const metadata = { title: "Discipline" };

const ERRORS: Record<string, string> = {
  target: "Choose a player or a team (not both).",
  card: "Choose a card.",
  suspended: "Games suspended must be a whole number.",
  empty: "Add a card, a suspension or a note.",
  game: "That game isn't in this league, or the player/team wasn't in it.",
};
const DONE: Record<string, string> = { added: "Record added.", deleted: "Record deleted." };

const CARD_STYLE: Record<string, string> = {
  yellow: "bg-yellow-200 text-yellow-900",
  blue: "bg-blue-200 text-blue-900",
  red: "bg-red-200 text-red-900",
};

export default async function DisciplinePage({
  searchParams,
}: {
  searchParams: Promise<{ league?: string; done?: string; error?: string }>;
}) {
  await requireAdmin();
  const [{ league, done, error }, leagues, records] = await Promise.all([
    searchParams,
    getLeagues(),
    getDisciplineRecords(),
  ]);
  const current = leagues.find((l) => l.id === Number(league));
  const [players, teams, games] = current
    ? await Promise.all([
        getLeaguePlayers(current.id),
        getTeamsForLeagueSeason(current.id),
        getGamesForLeagueSeason(current.id),
      ])
    : [[], [], []];
  const back = current ? `/admin/discipline?league=${current.id}` : "/admin/discipline";

  return (
    <>
      <h1 className="mb-6 font-display text-3xl uppercase text-brand-dark">Discipline</h1>

      {done && DONE[done] && <Notice kind="success">{DONE[done]}</Notice>}
      {error && <Notice kind="error">{ERRORS[error] ?? "Something went wrong."}</Notice>}

      <h2 className="mb-3 font-display text-xl uppercase text-brand-dark">Add a record</h2>
      <LeaguePicker leagues={leagues} selected={current?.id} action="/admin/discipline" />
      {current && (
        <form action={addDisciplineRecord.bind(null, current.id)} className="card mb-10 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="label" htmlFor="player_id">Player</label>
              <select className="input" id="player_id" name="player_id" defaultValue="">
                <option value="">—</option>
                {players.map((p) => (
                  <option key={`${p.player_id}-${p.team_name}`} value={p.player_id}>{p.name} ({p.team_name})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="team_id">…or a whole team</label>
              <select className="input" id="team_id" name="team_id" defaultValue="">
                <option value="">—</option>
                {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="game_id">Game (optional)</label>
              <select className="input" id="game_id" name="game_id" defaultValue="">
                <option value="">—</option>
                {games.map((g) => (
                  <option key={g.id} value={g.id}>
                    {fmtDate(g.starts_at)} {fmtTime(g.starts_at)}: {g.home_team} vs {g.away_team}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="card">Card</label>
              <select className="input" id="card" name="card" defaultValue="">
                <option value="">None</option>
                <option value="yellow">Yellow</option>
                <option value="blue">Blue</option>
                <option value="red">Red</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="games_suspended">Games suspended</label>
              <input className="input" id="games_suspended" name="games_suspended" type="number" min={0} max={255} defaultValue={0} />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="notes">Notes</label>
            <textarea className="input" id="notes" name="notes" placeholder="What happened, DBR/DBH ruling…" />
          </div>
          <button className="btn" type="submit">Add record</button>
        </form>
      )}

      <h2 className="mb-3 font-display text-xl uppercase text-brand-dark">Recent records</h2>
      {records.length === 0 ? (
        <div className="card text-gray-600">No discipline records.</div>
      ) : (
        <div className="card overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Who</th>
                <th className="px-4 py-3">Game</th>
                <th className="px-4 py-3">Card</th>
                <th className="px-4 py-3">Suspended</th>
                <th className="px-4 py-3">Notes</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {records.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="px-4 py-3">
                    <div className="font-medium">{r.player_name ?? r.team_name ?? "—"}</div>
                    {r.player_name && r.team_name && <div className="text-gray-500">{r.team_name}</div>}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {r.game_label ?? "—"}
                    {r.game_starts_at && <div className="text-xs">{fmtDate(r.game_starts_at)}</div>}
                  </td>
                  <td className="px-4 py-3">
                    {r.card ? <span className={`rounded px-2 py-0.5 text-xs font-semibold ${CARD_STYLE[r.card]}`}>{r.card}</span> : "—"}
                  </td>
                  <td className="px-4 py-3">{r.games_suspended ? `${r.games_suspended} game${r.games_suspended > 1 ? "s" : ""}` : "—"}</td>
                  <td className="max-w-xs whitespace-pre-line px-4 py-3 text-gray-600">{r.notes}</td>
                  <td className="px-4 py-3 text-right">
                    <form action={deleteDisciplineRecord.bind(null, r.id, back)}>
                      <ConfirmButton message="Delete this discipline record?">Delete</ConfirmButton>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
