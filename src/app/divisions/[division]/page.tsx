import Link from "next/link";
import { notFound } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import { getDivision, getDivisionPages, getLeagues } from "@/lib/queries";
import { fmtFee, leagueMeta } from "@/lib/format";

type Props = { params: Promise<{ division: string }> };

export async function generateMetadata({ params }: Props) {
  const division = await getDivision((await params).division);
  return { title: division ? `${division.name} Division` : "Division" };
}

export default async function DivisionPage({ params }: Props) {
  const division = await getDivision((await params).division);
  if (!division) notFound();
  const [leagues, allDivisionPages] = await Promise.all([getLeagues(division.id), getDivisionPages()]);
  const pages = allDivisionPages.filter((p) => p.division_id === division.id);

  return (
    <>
      <PageHeader
        title={`${division.name} Division`}
        subtitle={division.description ?? undefined}
        crumbs={[{ label: "Home", href: "/" }, { label: `${division.name} Division` }]}
      />
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="mb-8 flex flex-wrap gap-3">
          <Link href={`/divisions/${division.slug}/rules`} className="btn">
            {division.name} rules
          </Link>
          {pages.map((p) => (
            <Link key={p.slug} href={`/divisions/${division.slug}/info/${p.slug}`} className="btn">
              {p.title}
            </Link>
          ))}
          <Link href="/submit-score" className="btn">Submit your score</Link>
          <Link href="/register" className="btn-accent">Register</Link>
        </div>

        {leagues.length === 0 ? (
          <p className="text-gray-500">No leagues this season yet.</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {leagues.map((l) => (
              <Link
                key={l.id}
                href={`/divisions/${division.slug}/${l.slug}`}
                className="card block transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <h2 className="font-display text-xl uppercase text-brand-dark">{l.name}</h2>
                <p className="mt-1 text-sm text-gray-600">{leagueMeta(l)}</p>
                {l.venue_name && <p className="text-sm text-gray-500">{l.venue_name}</p>}
                {fmtFee(l.fee_cents) && (
                  <p className="mt-2 text-sm font-semibold">{fmtFee(l.fee_cents)} per team</p>
                )}
                <p className="mt-4 text-sm font-semibold text-brand">Standings & schedule →</p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
