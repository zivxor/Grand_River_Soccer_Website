import type { AdminLeague } from "@/lib/admin-queries";
import type { Division } from "@/lib/types";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function LeagueFields({ divisions, league }: { divisions: Division[]; league?: AdminLeague }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div>
        <label className="label" htmlFor="division_id">Division</label>
        <select className="input" id="division_id" name="division_id" required defaultValue={league?.division_id ?? ""}>
          <option value="" disabled>Choose…</option>
          {divisions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="name">Name</label>
        <input className="input" id="name" name="name" required maxLength={150} placeholder="Thursday 7v7 3rd Division" defaultValue={league?.name} />
      </div>
      <div>
        <label className="label" htmlFor="slug">Web address (optional)</label>
        <input className="input" id="slug" name="slug" maxLength={150} placeholder="made from the name" defaultValue={league?.slug} />
      </div>
      <div>
        <label className="label" htmlFor="format">Format</label>
        <select className="input" id="format" name="format" defaultValue={league?.format ?? "7v7"}>
          <option>5v5</option>
          <option>7v7</option>
          <option>11v11</option>
        </select>
      </div>
      <div>
        <label className="label" htmlFor="day_of_week">Night</label>
        <select className="input" id="day_of_week" name="day_of_week" defaultValue={league?.day_of_week ?? ""}>
          <option value="">Varies</option>
          {DAYS.map((d) => <option key={d}>{d}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="tier">Tier (optional)</label>
        <input className="input" id="tier" name="tier" maxLength={50} placeholder="Premier, 1st Division…" defaultValue={league?.tier ?? ""} />
      </div>
    </div>
  );
}

export const LEAGUE_ERRORS: Record<string, string> = {
  division: "Choose a division.",
  name: "Enter a league name.",
  slug: "The web address can only use lowercase letters, numbers and dashes.",
  format: "Choose a format and night.",
  taken: "That division already has a league with this name or web address.",
  reserved: "That web address is used by another page. Pick a different one.",
  "has-seasons": "This league has run in a season, so it can't be deleted. Retire it instead.",
};
