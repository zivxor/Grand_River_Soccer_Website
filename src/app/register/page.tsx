import Link from "next/link";
import Notice from "@/components/Notice";
import PageHeader from "@/components/PageHeader";
import { getCurrentSeason, getLeagues } from "@/lib/queries";
import { fmtFee, leagueMeta } from "@/lib/format";
import { registerForLeague } from "./actions";

export const metadata = { title: "Register" };

const ERRORS: Record<string, string> = {
  missing: "Please choose a league and fill in your name and email.",
  team: "Please enter a team name, or register as an individual.",
  waiver: "You need to accept the waiver to register.",
  closed: "Registration for that league is closed.",
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string; error?: string; league?: string }>;
}) {
  const [{ submitted, error, league }, season, leagues] = await Promise.all([
    searchParams,
    getCurrentSeason(),
    getLeagues(),
  ]);

  const open = Boolean(season?.registration_open);

  return (
    <>
      <PageHeader
        title="Register"
        subtitle={season ? `${season.name} season` : undefined}
        crumbs={[{ label: "Home", href: "/" }, { label: "Register" }]}
      />
      <div className="mx-auto max-w-2xl px-4 py-10">
        {submitted && (
          <Notice kind="success">
            You&apos;re registered! We&apos;ll email you with payment details and next steps.
          </Notice>
        )}
        {error && <Notice kind="error">{ERRORS[error] ?? "Something went wrong."}</Notice>}

        {!open ? (
          <div className="card text-gray-600">Registration is currently closed. Check back soon!</div>
        ) : (
          <form action={registerForLeague} className="card space-y-5">
            <div>
              <label className="label" htmlFor="league_id">League</label>
              <select className="input" id="league_id" name="league_id" required defaultValue={league ?? ""}>
                <option value="" disabled>Choose a league…</option>
                {[...new Set(leagues.map((l) => l.division_name))].map((div) => (
                  <optgroup key={div} label={div}>
                    {leagues
                      .filter((l) => l.division_name === div)
                      .map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.name} ({leagueMeta(l)}){fmtFee(l.fee_cents) ? ` – ${fmtFee(l.fee_cents)}` : ""}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <fieldset>
              <legend className="label">Registering as</legend>
              <div className="flex gap-6">
                <label className="flex items-center gap-2">
                  <input type="radio" name="type" value="team" defaultChecked /> A team
                </label>
                <label className="flex items-center gap-2">
                  <input type="radio" name="type" value="individual" /> An individual (place me on a team)
                </label>
              </div>
            </fieldset>

            <div>
              <label className="label" htmlFor="team_name">Team name (teams only)</label>
              <input className="input" id="team_name" name="team_name" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="contact_name">Your name</label>
                <input className="input" id="contact_name" name="contact_name" required />
              </div>
              <div>
                <label className="label" htmlFor="contact_phone">Phone</label>
                <input className="input" id="contact_phone" name="contact_phone" type="tel" />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="contact_email">Email</label>
              <input className="input" id="contact_email" name="contact_email" type="email" required />
            </div>

            <div>
              <label className="label" htmlFor="notes">Anything we should know? (optional)</label>
              <textarea className="input" id="notes" name="notes" />
            </div>

            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" name="waiver" required className="mt-1" />
              <span>
                I have read and accept the{" "}
                <Link href="/policies/waiver" target="_blank" className="text-brand underline">
                  player waiver
                </Link>{" "}
                and the{" "}
                <Link href="/policies/refund-policy" target="_blank" className="text-brand underline">
                  refund policy
                </Link>
                .
              </span>
            </label>

            <button className="btn-accent w-full text-lg" type="submit">Register</button>
          </form>
        )}
      </div>
    </>
  );
}
