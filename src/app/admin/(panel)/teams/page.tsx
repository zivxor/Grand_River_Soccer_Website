import Link from "next/link";
import Notice from "@/components/Notice";
import LeaguePicker from "@/components/admin/LeaguePicker";
import { requireAdmin } from "@/lib/auth";
import { getTeamsForLeagueSeason } from "@/lib/admin-queries";
import { getLeagues } from "@/lib/queries";
import { addTeam } from "./actions";

export const metadata = { title: "Teams" };

const ERRORS: Record<string, string> = {
  name: "Enter a team name.",
  taken: "There's already a team with that name in this league.",
};
const DONE: Record<string, string> = { added: "Team added.", deleted: "Team deleted." };

export default async function TeamsPage({
  searchParams,
}: {
  searchParams: Promise<{ league?: string; done?: string; error?: string }>;
}) {
  await requireAdmin();
  const [{ league, done, error }, leagues] = await Promise.all([searchParams, getLeagues()]);
  const current = leagues.find((l) => l.id === Number(league));
  const teams = current ? await getTeamsForLeagueSeason(current.id) : [];

  return (
    <>
      <h1 className="mb-6 font-display text-3xl uppercase text-brand-dark">Teams</h1>
      <LeaguePicker leagues={leagues} selected={current?.id} action="/admin/teams" />

      {done && DONE[done] && <Notice kind="success">{DONE[done]}</Notice>}
      {error && <Notice kind="error">{ERRORS[error] ?? "Something went wrong."}</Notice>}

      {!current ? (
        <div className="card text-gray-600">Choose a league to see and edit its teams.</div>
      ) : (
        <>
          <form action={addTeam.bind(null, current.id)} className="card mb-8 flex flex-wrap items-end gap-3">
            <div className="min-w-64 flex-1">
              <label className="label" htmlFor="name">New team name</label>
              <input className="input" id="name" name="name" required maxLength={100} />
            </div>
            <button className="btn" type="submit">Add team</button>
          </form>

          {teams.length === 0 ? (
            <div className="card text-gray-600">No teams in {current.name} yet.</div>
          ) : (
            <div className="card overflow-x-auto p-0">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Team</th>
                    <th className="px-4 py-3">Players</th>
                    <th className="px-4 py-3">Games</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {teams.map((t) => (
                    <tr key={t.id}>
                      <td className="px-4 py-3 font-medium">{t.name}</td>
                      <td className="px-4 py-3">{t.players}</td>
                      <td className="px-4 py-3">{t.games}</td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/admin/teams/${t.id}`} className="font-medium text-brand hover:underline">Roster &amp; edit</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}
