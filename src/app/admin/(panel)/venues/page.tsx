import Link from "next/link";
import Notice from "@/components/Notice";
import VenueFields, { VENUE_ERRORS } from "@/components/admin/VenueFields";
import { requireAdmin } from "@/lib/auth";
import { getAllVenues } from "@/lib/admin-queries";
import { createVenue } from "./actions";

export const metadata = { title: "Venues" };

const DONE: Record<string, string> = { created: "Venue added.", saved: "Venue saved.", deleted: "Venue deleted." };

export default async function VenuesPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; error?: string }>;
}) {
  await requireAdmin();
  const [{ done, error }, venues] = await Promise.all([searchParams, getAllVenues()]);

  return (
    <>
      <h1 className="mb-6 font-display text-3xl uppercase text-brand-dark">Venues</h1>
      {done && DONE[done] && <Notice kind="success">{DONE[done]}</Notice>}
      {error && <Notice kind="error">{VENUE_ERRORS[error] ?? "Something went wrong."}</Notice>}

      {venues.length === 0 ? (
        <div className="card mb-8 text-gray-600">No venues yet.</div>
      ) : (
        <div className="card mb-8 divide-y divide-gray-100 p-0">
          {venues.map((v) => (
            <div key={v.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div>
                <div className="font-medium">{v.name}</div>
                {v.address && <div className="text-sm text-gray-600">{v.address}</div>}
              </div>
              <Link href={`/admin/venues/${v.id}`} className="text-sm font-medium text-brand hover:underline">Edit</Link>
            </div>
          ))}
        </div>
      )}

      <form action={createVenue} className="card space-y-4">
        <h2 className="font-display text-xl uppercase text-brand-dark">New venue</h2>
        <VenueFields />
        <button className="btn" type="submit">Add venue</button>
      </form>
    </>
  );
}
