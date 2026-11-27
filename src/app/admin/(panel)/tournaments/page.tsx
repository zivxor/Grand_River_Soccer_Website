import Link from "next/link";
import Notice from "@/components/Notice";
import TournamentFields, { TOURNAMENT_ERRORS } from "@/components/admin/TournamentFields";
import { requireAdmin } from "@/lib/auth";
import { getAllTournaments, getVenues } from "@/lib/admin-queries";
import { fmtDay } from "@/lib/format";
import { createTournament } from "./actions";

export const metadata = { title: "Tournaments" };

const DONE: Record<string, string> = { created: "Tournament added.", saved: "Tournament saved.", deleted: "Tournament deleted." };

export default async function TournamentsAdmin({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; error?: string }>;
}) {
  await requireAdmin();
  const [{ done, error }, tournaments, venues] = await Promise.all([searchParams, getAllTournaments(), getVenues()]);

  return (
    <>
      <h1 className="mb-6 font-display text-3xl uppercase text-brand-dark">Tournaments</h1>
      {done && DONE[done] && <Notice kind="success">{DONE[done]}</Notice>}
      {error && <Notice kind="error">{TOURNAMENT_ERRORS[error] ?? "Something went wrong."}</Notice>}

      {tournaments.length === 0 ? (
        <div className="card mb-8 text-gray-600">No tournaments yet.</div>
      ) : (
        <div className="card mb-8 divide-y divide-gray-100 p-0">
          {tournaments.map((t) => (
            <div key={t.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div>
                <span className="font-medium">{t.name}</span>
                <span className="ml-2 text-sm text-gray-600">{t.starts_on ? fmtDay(t.starts_on) : "No date"}</span>
                {!t.is_published && <span className="ml-2 rounded bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">Hidden</span>}
              </div>
              <Link href={`/admin/tournaments/${t.id}`} className="text-sm font-medium text-brand hover:underline">Edit</Link>
            </div>
          ))}
        </div>
      )}

      <form action={createTournament} className="card space-y-4">
        <h2 className="font-display text-xl uppercase text-brand-dark">New tournament</h2>
        <TournamentFields venues={venues} />
        <button className="btn" type="submit">Add tournament</button>
      </form>
    </>
  );
}
