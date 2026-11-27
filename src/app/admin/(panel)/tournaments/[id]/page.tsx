import Link from "next/link";
import { notFound } from "next/navigation";
import Notice from "@/components/Notice";
import ConfirmButton from "@/components/admin/ConfirmButton";
import TournamentFields, { TOURNAMENT_ERRORS } from "@/components/admin/TournamentFields";
import { requireAdmin } from "@/lib/auth";
import { getTournament, getVenues } from "@/lib/admin-queries";
import { deleteTournament, updateTournament } from "../actions";

export const metadata = { title: "Edit tournament" };

export default async function EditTournamentPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdmin();
  const [{ id }, { error }] = await Promise.all([params, searchParams]);
  const [tournament, venues] = await Promise.all([getTournament(Number(id)), getVenues()]);
  if (!tournament) notFound();

  return (
    <>
      <Link href="/admin/tournaments" className="text-sm text-brand hover:underline">← All tournaments</Link>
      <h1 className="mt-2 mb-6 font-display text-3xl uppercase text-brand-dark">{tournament.name}</h1>
      {error && <Notice kind="error">{TOURNAMENT_ERRORS[error] ?? "Something went wrong."}</Notice>}

      <form action={updateTournament.bind(null, tournament.id)} className="card mb-6 space-y-4">
        <TournamentFields venues={venues} tournament={tournament} />
        <button className="btn" type="submit">Save tournament</button>
      </form>
      <form action={deleteTournament.bind(null, tournament.id)}>
        <ConfirmButton message={`Delete ${tournament.name}?`}>Delete this tournament</ConfirmButton>
      </form>
    </>
  );
}
