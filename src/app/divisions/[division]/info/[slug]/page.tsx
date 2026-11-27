import { notFound } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import Prose from "@/components/Prose";
import { getDivision, getDivisionPage } from "@/lib/queries";

type Props = { params: Promise<{ division: string; slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { division, slug } = await params;
  const page = await getDivisionPage(division, slug);
  return { title: page?.title ?? "Page" };
}

/** A page in a division's menu, e.g. Women's → OSL Competitive Team. Edited in Admin → Page text. */
export default async function DivisionInfoPage({ params }: Props) {
  const { division: divisionSlug, slug } = await params;
  const [division, page] = await Promise.all([getDivision(divisionSlug), getDivisionPage(divisionSlug, slug)]);
  if (!division || !page) notFound();

  return (
    <>
      <PageHeader
        title={page.title}
        crumbs={[
          { label: "Home", href: "/" },
          { label: `${division.name} Division`, href: `/divisions/${division.slug}` },
          { label: page.title },
        ]}
      />
      <div className="mx-auto max-w-3xl px-4 py-10">
        {page.image_url && (
          // Admins can point at any https image, so a plain <img> (next/image needs each host listed)
          // eslint-disable-next-line @next/next/no-img-element
          <img src={page.image_url} alt="" className="mb-8 w-full rounded-lg object-cover shadow-sm" />
        )}
        <Prose body={page.body} />
      </div>
    </>
  );
}
