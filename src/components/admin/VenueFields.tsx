import type { AdminVenue } from "@/lib/admin-queries";

export default function VenueFields({ venue }: { venue?: AdminVenue }) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <div>
        <label className="label" htmlFor="name">Name</label>
        <input className="input" id="name" name="name" required maxLength={150} defaultValue={venue?.name} />
      </div>
      <div>
        <label className="label" htmlFor="address">Address</label>
        <input className="input" id="address" name="address" maxLength={255} defaultValue={venue?.address ?? ""} />
      </div>
      <div>
        <label className="label" htmlFor="map_url">Map link</label>
        <input className="input" id="map_url" name="map_url" type="url" maxLength={500} placeholder="https://maps.google.com/…" defaultValue={venue?.map_url ?? ""} />
      </div>
    </div>
  );
}

export const VENUE_ERRORS: Record<string, string> = {
  name: "Enter the venue name.",
  url: "The map link must start with https://",
};
