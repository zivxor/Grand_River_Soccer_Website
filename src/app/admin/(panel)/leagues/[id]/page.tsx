import Link from "next/link";
import { notFound } from "next/navigation";
import Notice from "@/components/Notice";
import ConfirmButton from "@/components/admin/ConfirmButton";
import LeagueFields, { LEAGUE_ERRORS } from "@/components/admin/LeagueFields";
import { requireAdmin } from "@/lib/auth";
import { getLeagueById } from "@/lib/admin-queries";
import { getDivisions } from "@/lib/queries";
import { deleteLeague, setLeagueActive, updateLeague } from "../actions";

export const metadata = { title: "Edit league" };

const DONE: Record<string, string> = {
  saved: "League saved.",
  retired: "League retired. It's hidden from the site and won't be copied into new seasons.",
  restored: "League is active again.",
};

export default async function EditLeaguePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ done?: string; error?: string }>;
}) {
  await requireAdmin();
  const [{ id }, { done, error }] = await Promise.all([params, searchParams]);
  const [league, divisions] = await Promise.all([getLeagueById(Number(id)), getDivisions()]);
  if (!league) notFound();

  return (
    <>
      <Link href="/admin/leagues" className="text-sm text-brand hover:underline">← All leagues</Link>
      <h1 className="mt-2 mb-6 font-display text-3xl uppercase text-brand-dark">{league.name}</h1>

      {done && DONE[done] && <Notice kind="success">{DONE[done]}</Notice>}
      {error && <Notice kind="error">{LEAGUE_ERRORS[error] ?? "Something went wrong."}</Notice>}

      <form action={updateLeague.bind(null, league.id)} className="card mb-6 space-y-4">
        <LeagueFields divisions={divisions} league={league} />
        <p className="text-sm text-gray-500">Changing the web address breaks old links and bookmarks to this league.</p>
        <button className="btn" type="submit">Save league</button>
      </form>

      <div className="flex flex-wrap gap-6">
        <form action={setLeagueActive.bind(null, league.id, !league.is_active)}>
          <button type="submit" className="text-sm font-medium text-brand hover:underline">
            {league.is_active ? "Retire this league" : "Make this league active again"}
          </button>
        </form>
        {league.seasons === 0 && (
          <form action={deleteLeague.bind(null, league.id)}>
            <ConfirmButton message={`Delete ${league.name}?`}>Delete this league</ConfirmButton>
          </form>
        )}
      </div>
    </>
  );
}
