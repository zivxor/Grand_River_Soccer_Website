import type { League } from "@/lib/types";
import { leagueMeta } from "@/lib/format";

/** Choose which league (in the current season) a page shows. Plain GET form, no JS. */
export default function LeaguePicker({
  leagues,
  selected,
  action,
}: {
  leagues: League[];
  selected?: number;
  action: string;
}) {
  const divisions = [...new Set(leagues.map((l) => l.division_name))];
  return (
    <form method="get" action={action} className="mb-6 flex flex-wrap items-end gap-3">
      <div className="min-w-72 flex-1">
        <label className="label" htmlFor="league">League</label>
        <select className="input" id="league" name="league" defaultValue={selected ?? ""} required>
          <option value="" disabled>Choose a league…</option>
          {divisions.map((div) => (
            <optgroup key={div} label={div}>
              {leagues
                .filter((l) => l.division_name === div)
                .map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} ({leagueMeta(l)})
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
      </div>
      <button className="btn" type="submit">Show</button>
    </form>
  );
}
