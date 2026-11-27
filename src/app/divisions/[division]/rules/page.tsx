import { notFound } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import Prose from "@/components/Prose";
import { getDivision, getPage } from "@/lib/queries";

type Props = { params: Promise<{ division: string }> };

export async function generateMetadata({ params }: Props) {
  const division = await getDivision((await params).division);
  return { title: division ? `${division.name} Rules` : "Rules" };
}

export default async function RulesPage({ params }: Props) {
  const division = await getDivision((await params).division);
  if (!division) notFound();
  // Rules live in the pages table as "rules-<division slug>"
  const page = await getPage(`rules-${division.slug}`);

  return (
    <>
      <PageHeader
        title={page?.title ?? `${division.name} Rules`}
        crumbs={[
          { label: "Home", href: "/" },
          { label: `${division.name} Division`, href: `/divisions/${division.slug}` },
          { label: "Rules" },
        ]}
      />
      <div className="mx-auto max-w-3xl px-4 py-10">
        {page ? <Prose body={page.body} /> : <p className="text-gray-500">Rules coming soon.</p>}
      </div>
    </>
  );
}
