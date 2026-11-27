import Link from "next/link";
import Notice from "@/components/Notice";
import { requireAdmin } from "@/lib/auth";
import { getPendingSubmissions, getRecentlyReviewed } from "@/lib/admin-queries";
import { fmtDate, fmtTime } from "@/lib/format";
import { approveSubmission, rejectSubmission } from "./actions";

export const metadata = { title: "Scores" };

export default async function ScoresPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; error?: string }>;
}) {
  await requireAdmin();
  const [{ done, error }, pending, reviewed] = await Promise.all([
    searchParams,
    getPendingSubmissions(),
    getRecentlyReviewed(),
  ]);

  // Flag games where captains sent in different scores
  const scoresByGame = new Map<number, Set<string>>();
  for (const s of pending) {
    const set = scoresByGame.get(s.game_id) ?? new Set();
    set.add(`${s.home_score}-${s.away_score}`);
    scoresByGame.set(s.game_id, set);
  }

  return (
    <>
      <h1 className="font-display text-3xl uppercase text-brand-dark">Score submissions</h1>
      <p className="mt-1 mb-6 text-gray-600">
        Approving a score makes the game final and updates the standings. To fix a score after
        that, edit the game in the <Link href="/admin/schedule" className="text-brand hover:underline">schedule</Link>.
      </p>

      {done === "approved" && <Notice kind="success">Score approved. Standings are updated.</Notice>}
      {done === "rejected" && <Notice kind="success">Submission rejected.</Notice>}
      {error === "gone" && <Notice kind="error">That submission was already reviewed.</Notice>}

      {pending.length === 0 ? (
        <div className="card text-gray-600">Nothing to review right now.</div>
      ) : (
        <div className="space-y-4">
          {pending.map((s) => {
            const conflict = (scoresByGame.get(s.game_id)?.size ?? 0) > 1;
            return (
              <div key={s.id} className="card">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="text-sm text-gray-500">
                      {s.league_name} · {fmtDate(s.starts_at)} {fmtTime(s.starts_at)}
                    </div>
                    <div className="mt-1 text-lg font-semibold">
                      {s.home_team} <span className="font-display text-2xl text-brand-dark">{s.home_score}–{s.away_score}</span> {s.away_team}
                    </div>
                    <div className="mt-1 text-sm text-gray-600">
                      From {s.submitted_by_name} ({s.submitted_by_email}), {fmtDate(s.created_at)}
                    </div>
                    {s.notes && <p className="mt-2 whitespace-pre-line text-sm text-gray-700">“{s.notes}”</p>}
                    <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
                      {conflict && (
                        <span className="rounded bg-amber-100 px-2 py-1 text-amber-800">
                          Captains sent different scores for this game
                        </span>
                      )}
                      {s.game_status === "final" && (
                        <span className="rounded bg-gray-100 px-2 py-1 text-gray-700">
                          Game is already final at {s.game_home_score}–{s.game_away_score}. Approving replaces it.
                        </span>
                      )}
                      {s.game_status === "cancelled" && (
                        <span className="rounded bg-gray-100 px-2 py-1 text-gray-700">Game is marked cancelled</span>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <form action={approveSubmission.bind(null, s.id)}>
                      <button className="btn" type="submit">Approve</button>
                    </form>
                    <form action={rejectSubmission.bind(null, s.id)}>
                      <button className="rounded-md border border-gray-300 px-5 py-2.5 font-semibold text-gray-700 hover:bg-gray-50" type="submit">
                        Reject
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {reviewed.length > 0 && (
        <>
          <h2 className="mt-10 mb-3 font-display text-xl uppercase text-brand-dark">Recently reviewed</h2>
          <div className="card overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <tbody className="divide-y divide-gray-100">
                {reviewed.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2">{r.home_team} {r.home_score}–{r.away_score} {r.away_team}</td>
                    <td className="px-4 py-2 text-gray-600">from {r.submitted_by_name}</td>
                    <td className={`px-4 py-2 font-medium ${r.status === "approved" ? "text-green-700" : "text-red-700"}`}>{r.status}</td>
                    <td className="px-4 py-2 text-gray-500">
                      {r.reviewer ?? "—"}{r.reviewed_at ? `, ${fmtDate(r.reviewed_at)}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
