import Link from "next/link";
import { notFound } from "next/navigation";
import Notice from "@/components/Notice";
import ConfirmButton from "@/components/admin/ConfirmButton";
import VenueFields, { VENUE_ERRORS } from "@/components/admin/VenueFields";
import { requireAdmin } from "@/lib/auth";
import { getVenue } from "@/lib/admin-queries";
import { deleteVenue, updateVenue } from "../actions";

export const metadata = { title: "Edit venue" };

export default async function EditVenuePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdmin();
  const [{ id }, { error }] = await Promise.all([params, searchParams]);
  const venue = await getVenue(Number(id));
  if (!venue) notFound();

  return (
    <>
      <Link href="/admin/venues" className="text-sm text-brand hover:underline">← All venues</Link>
      <h1 className="mt-2 mb-6 font-display text-3xl uppercase text-brand-dark">{venue.name}</h1>
      {error && <Notice kind="error">{VENUE_ERRORS[error] ?? "Something went wrong."}</Notice>}

      <form action={updateVenue.bind(null, venue.id)} className="card mb-6 space-y-4">
        <VenueFields venue={venue} />
        <button className="btn" type="submit">Save venue</button>
      </form>

      <form action={deleteVenue.bind(null, venue.id)}>
        <ConfirmButton
          message={
            venue.uses > 0
              ? `${venue.name} is used by ${venue.uses} game(s), league seasons or tournaments. They'll be kept with no venue. Delete it?`
              : `Delete ${venue.name}?`
          }
        >
          Delete this venue
        </ConfirmButton>
      </form>
    </>
  );
}
