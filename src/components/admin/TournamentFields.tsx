import type { AdminTournament, Venue } from "@/lib/admin-queries";

export default function TournamentFields({ venues, tournament }: { venues: Venue[]; tournament?: AdminTournament }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label className="label" htmlFor="name">Name</label>
          <input className="input" id="name" name="name" required maxLength={150} defaultValue={tournament?.name} />
        </div>
        <div>
          <label className="label" htmlFor="slug">Slug (optional)</label>
          <input className="input" id="slug" name="slug" maxLength={150} placeholder="made from the name" defaultValue={tournament?.slug} />
        </div>
        <div>
          <label className="label" htmlFor="venue_id">Venue</label>
          <select className="input" id="venue_id" name="venue_id" defaultValue={tournament?.venue_id ?? ""}>
            <option value="">Not set</option>
            {venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="starts_on">Starts</label>
          <input className="input" id="starts_on" name="starts_on" type="date" defaultValue={tournament?.starts_on ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="ends_on">Ends</label>
          <input className="input" id="ends_on" name="ends_on" type="date" defaultValue={tournament?.ends_on ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="registration_url">Registration link</label>
          <input className="input" id="registration_url" name="registration_url" maxLength={500} placeholder="https://…" defaultValue={tournament?.registration_url ?? ""} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="description">Description</label>
        <textarea className="input min-h-32" id="description" name="description" defaultValue={tournament?.description ?? ""} />
      </div>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="is_published" defaultChecked={Boolean(tournament?.is_published)} className="h-4 w-4" />
        <span>Show on the Tournaments page</span>
      </label>
    </>
  );
}

export const TOURNAMENT_ERRORS: Record<string, string> = {
  name: "Enter a name.",
  slug: "The slug can only use lowercase letters, numbers and dashes.",
  date: "Enter real calendar dates.",
  order: "The end date can't be before the start date.",
  url: "The registration link must start with https:// or /.",
  taken: "Another tournament already uses that slug.",
};
