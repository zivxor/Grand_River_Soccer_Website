import Link from "next/link";
import { notFound } from "next/navigation";
import Notice from "@/components/Notice";
import { STATUS_STYLE } from "@/components/admin/registrationStatus";
import { requireAdmin } from "@/lib/auth";
import { getRegistration, getTeamsForLeagueSeason } from "@/lib/admin-queries";
import { fmtDate, fmtTime } from "@/lib/format";
import { addRegistrationToTeam, createTeamFromRegistration, setRegistrationStatus } from "../actions";

export const metadata = { title: "Registration" };

const ERRORS: Record<string, string> = {
  status: "Choose a status.",
  name: "Enter a team name.",
  taken: "There's already a team with that name in this league. Pick another name.",
  team: "Choose a team from this league.",
  gone: "This registration has already been placed on a team.",
};
const DONE: Record<string, string> = {
  status: "Status saved.",
  placed: "Done. They're on the team and the registration is confirmed.",
};

export default async function RegistrationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ done?: string; error?: string }>;
}) {
  await requireAdmin();
  const [{ id }, { done, error }] = await Promise.all([params, searchParams]);
  const reg = await getRegistration(Number(id));
  if (!reg) notFound();
  const teams = reg.type === "individual" && !reg.placed_team_id ? await getTeamsForLeagueSeason(reg.league_season_id) : [];

  return (
    <>
      <Link href="/admin/registrations" className="text-sm text-brand hover:underline">← All registrations</Link>
      <div className="mt-2 mb-6 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-3xl uppercase text-brand-dark">
          {reg.type === "team" ? reg.team_name : reg.contact_name}
        </h1>
        <span className={`rounded px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[reg.status]}`}>{reg.status}</span>
      </div>

      {done && DONE[done] && <Notice kind="success">{DONE[done]}</Notice>}
      {error && <Notice kind="error">{ERRORS[error] ?? "Something went wrong."}</Notice>}

      <div className="card mb-6">
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[max-content_1fr]">
          <dt className="font-medium text-gray-500">League</dt>
          <dd>{reg.division_name}: {reg.league_name} ({reg.season_name})</dd>
          <dt className="font-medium text-gray-500">Type</dt>
          <dd>{reg.type === "team" ? "Team" : "Individual (needs a team)"}</dd>
          <dt className="font-medium text-gray-500">Contact</dt>
          <dd>
            {reg.contact_name} · <a href={`mailto:${reg.contact_email}`} className="text-brand hover:underline">{reg.contact_email}</a>
            {reg.contact_phone && ` · ${reg.contact_phone}`}
          </dd>
          <dt className="font-medium text-gray-500">Received</dt>
          <dd>{fmtDate(reg.created_at)} {fmtTime(reg.created_at)}</dd>
          <dt className="font-medium text-gray-500">Waiver</dt>
          <dd>{reg.waiver_accepted_at ? `Accepted ${fmtDate(reg.waiver_accepted_at)}` : "Not accepted"}</dd>
          {reg.notes && (
            <>
              <dt className="font-medium text-gray-500">Notes</dt>
              <dd className="whitespace-pre-line">{reg.notes}</dd>
            </>
          )}
        </dl>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form action={setRegistrationStatus.bind(null, reg.id)} className="card space-y-4">
          <h2 className="font-semibold">Status</h2>
          <select className="input" name="status" defaultValue={reg.status}>
            <option value="pending">Pending: just received</option>
            <option value="paid">Paid</option>
            <option value="confirmed">Confirmed: on a team</option>
            <option value="waitlist">Waitlist</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <button className="btn" type="submit">Save status</button>
        </form>

        <div className="card space-y-4">
          <h2 className="font-semibold">Team</h2>
          {reg.placed_team_id ? (
            <p>
              On{" "}
              <Link href={`/admin/teams/${reg.placed_team_id}`} className="font-medium text-brand hover:underline">
                {reg.placed_team_name}
              </Link>
              .
            </p>
          ) : reg.type === "team" ? (
            <form action={createTeamFromRegistration.bind(null, reg.id)} className="space-y-4">
              <p className="text-gray-600">Creates the team in {reg.league_name} with {reg.contact_name} as captain.</p>
              <div>
                <label className="label" htmlFor="team_name">Team name</label>
                <input className="input" id="team_name" name="team_name" required maxLength={100} defaultValue={reg.team_name ?? ""} />
              </div>
              <button className="btn" type="submit">Create team</button>
            </form>
          ) : teams.length === 0 ? (
            <p className="text-gray-600">
              {reg.league_name} has no teams yet.{" "}
              <Link href={`/admin/teams?league=${reg.league_season_id}`} className="text-brand hover:underline">Add one</Link>.
            </p>
          ) : (
            <form action={addRegistrationToTeam.bind(null, reg.id)} className="space-y-4">
              <p className="text-gray-600">Adds {reg.contact_name} to a team&apos;s roster as a player.</p>
              <select className="input" name="team_id" required defaultValue="">
                <option value="" disabled>Choose a team…</option>
                {teams.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.players} players)</option>)}
              </select>
              <button className="btn" type="submit">Add to team</button>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
