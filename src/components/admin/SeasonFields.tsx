import type { AdminSeason } from "@/lib/admin-queries";

export function SeasonFields({ season }: { season?: AdminSeason }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div>
        <label className="label" htmlFor="name">Name</label>
        <input className="input" id="name" name="name" required maxLength={100} placeholder="Spring 2027" defaultValue={season?.name} />
      </div>
      <div>
        <label className="label" htmlFor="slug">Slug (optional)</label>
        <input className="input" id="slug" name="slug" maxLength={100} placeholder="made from the name" defaultValue={season?.slug} />
      </div>
      <div>
        <label className="label" htmlFor="starts_on">First game day</label>
        <input className="input" id="starts_on" name="starts_on" type="date" defaultValue={season?.starts_on ?? ""} />
      </div>
      <div>
        <label className="label" htmlFor="ends_on">Last game day</label>
        <input className="input" id="ends_on" name="ends_on" type="date" defaultValue={season?.ends_on ?? ""} />
      </div>
    </div>
  );
}

export const SEASON_ERRORS: Record<string, string> = {
  name: "Enter a season name.",
  slug: "The slug can only use lowercase letters, numbers and dashes.",
  date: "Enter the dates as real calendar dates.",
  order: "The last game day can't be before the first.",
  taken: "Another season already uses that slug.",
  "has-leagues": "Take every league out of this season before deleting it.",
  numbers: "Fees must be dollar amounts (like 850 or 850.00) and team limits whole numbers.",
  "in-use": "A league with teams or registrations can't be taken out of the season.",
};
