import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import { getPagesByCategory } from "@/lib/queries";

export const metadata = { title: "Policies & Guidelines" };

export default async function PoliciesPage() {
  const policies = await getPagesByCategory("policy");
  return (
    <>
      <PageHeader title="Policies & Guidelines" crumbs={[{ label: "Home", href: "/" }, { label: "Policies & Guidelines" }]} />
      <div className="mx-auto grid max-w-4xl gap-4 px-4 py-10 sm:grid-cols-2">
        {policies.map((p) => (
          <Link key={p.slug} href={`/policies/${p.slug}`} className="card block hover:shadow-md">
            <h2 className="font-display text-xl uppercase text-brand-dark">{p.title}</h2>
            <p className="mt-2 text-sm font-semibold text-brand">Read →</p>
          </Link>
        ))}
      </div>
    </>
  );
}
