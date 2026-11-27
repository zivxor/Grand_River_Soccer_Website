import PageHeader from "@/components/PageHeader";
import { getTournaments } from "@/lib/queries";
import { fmtDate } from "@/lib/format";

export const metadata = { title: "Tournaments" };

export default async function TournamentsPage() {
  const tournaments = await getTournaments();
  return (
    <>
      <PageHeader title="Tournaments" crumbs={[{ label: "Home", href: "/" }, { label: "Tournaments" }]} />
      <div className="mx-auto max-w-4xl px-4 py-10">
        {tournaments.length === 0 ? (
          <div className="card text-gray-600">No tournaments announced yet. Check back soon!</div>
        ) : (
          <div className="space-y-6">
            {tournaments.map((t) => (
              <article key={t.id} className="card">
                <h2 className="font-display text-2xl uppercase text-brand-dark">{t.name}</h2>
                <p className="text-sm text-gray-600">
                  {t.starts_on && fmtDate(t.starts_on)}
                  {t.ends_on && ` – ${fmtDate(t.ends_on)}`}
                  {t.venue_name && ` · ${t.venue_name}`}
                </p>
                {t.description && <p className="mt-3 whitespace-pre-line text-gray-700">{t.description}</p>}
                {t.registration_url && (
                  <a href={t.registration_url} className="btn-accent mt-4">
                    Register for this tournament
                  </a>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
