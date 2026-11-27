import Link from "next/link";
import { notFound } from "next/navigation";
import Notice from "@/components/Notice";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { requireAdmin } from "@/lib/auth";
import { getRoster, getTeam } from "@/lib/admin-queries";
import { addPlayer, deleteTeam, removePlayer, renameTeam, setPlayerRole } from "../actions";

export const metadata = { title: "Team" };

const ERRORS: Record<string, string> = {
  name: "Enter a team name.",
  taken: "There's already a team with that name in this league.",
  player: "Enter the player's first name, last name and email.",
  "has-games": "This team has games on the schedule. Delete those games first.",
  "has-discipline": "This team has discipline records, so it can't be deleted.",
};
const DONE: Record<string, string> = {
  renamed: "Team renamed.",
  player: "Player added.",
  removed: "Player removed from the team.",
};

export default async function TeamPage({
  params,
  searchParams,
}: {
  params: Promise<{ teamId: string }>;
  searchParams: Promise<{ done?: string; error?: string }>;
}) {
  await requireAdmin();
  const [{ teamId }, { done, error }] = await Promise.all([params, searchParams]);
  const team = await getTeam(Number(teamId));
  if (!team) notFound();
  const roster = await getRoster(team.id);

  return (
    <>
      <Link href={`/admin/teams?league=${team.league_season_id}`} className="text-sm text-brand hover:underline">← Back to teams</Link>
      <h1 className="mt-2 mb-6 font-display text-3xl uppercase text-brand-dark">{team.name}</h1>

      {done && DONE[done] && <Notice kind="success">{DONE[done]}</Notice>}
      {error && <Notice kind="error">{ERRORS[error] ?? "Something went wrong."}</Notice>}

      <h2 className="mb-3 font-display text-xl uppercase text-brand-dark">Roster</h2>
      {roster.length === 0 ? (
        <div className="card mb-6 text-gray-600">No players yet.</div>
      ) : (
        <div className="card mb-6 overflow-x-auto p-0">
          <table className="w-full text-left text-sm">
            <tbody className="divide-y divide-gray-100">
              {roster.map((p) => (
                <tr key={p.player_id}>
                  <td className="px-4 py-3 font-medium">
                    {p.first_name} {p.last_name}
                    {p.role === "captain" && (
                      <span className="ml-2 rounded bg-brand-light px-2 py-0.5 text-xs font-semibold text-brand-dark">Captain</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{p.email}</td>
                  <td className="px-4 py-3 text-gray-600">{p.phone ?? ""}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-4">
                      <form action={setPlayerRole.bind(null, team.id, p.player_id, p.role === "captain" ? "player" : "captain")}>
                        <button type="submit" className="text-sm font-medium text-brand hover:underline">
                          {p.role === "captain" ? "Remove captain" : "Make captain"}
                        </button>
                      </form>
                      <form action={removePlayer.bind(null, team.id, p.player_id)}>
                        <ConfirmButton message={`Remove ${p.first_name} ${p.last_name} from ${team.name}?`}>Remove</ConfirmButton>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <form action={addPlayer.bind(null, team.id)} className="card mb-10 space-y-4">
        <h3 className="font-semibold">Add a player</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="label" htmlFor="first_name">First name</label>
            <input className="input" id="first_name" name="first_name" required maxLength={60} />
          </div>
          <div>
            <label className="label" htmlFor="last_name">Last name</label>
            <input className="input" id="last_name" name="last_name" required maxLength={60} />
          </div>
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input className="input" id="email" name="email" type="email" required />
          </div>
          <div>
            <label className="label" htmlFor="phone">Phone</label>
            <input className="input" id="phone" name="phone" type="tel" maxLength={30} />
          </div>
          <div>
            <label className="label" htmlFor="role">Role</label>
            <select className="input" id="role" name="role" defaultValue="player">
              <option value="player">Player</option>
              <option value="captain">Captain</option>
            </select>
          </div>
        </div>
        <p className="text-sm text-gray-500">
          If a player with this email is already in the system, they&apos;re added with the details they already have.
        </p>
        <button className="btn" type="submit">Add player</button>
      </form>

      <h2 className="mb-3 font-display text-xl uppercase text-brand-dark">Team settings</h2>
      <form action={renameTeam.bind(null, team.id)} className="card mb-6 flex flex-wrap items-end gap-3">
        <div className="min-w-64 flex-1">
          <label className="label" htmlFor="name">Team name</label>
          <input className="input" id="name" name="name" required maxLength={100} defaultValue={team.name} />
        </div>
        <button className="btn" type="submit">Rename</button>
      </form>
      <form action={deleteTeam.bind(null, team.id, team.league_season_id)}>
        <ConfirmButton message={`Delete ${team.name}? This can't be undone.`}>Delete this team</ConfirmButton>
      </form>
    </>
  );
}
