import PageHeader from "@/components/PageHeader";
import Prose from "@/components/Prose";
import { getPage } from "@/lib/queries";

export const metadata = { title: "Mission & Values" };

export default async function AboutPage() {
  const page = await getPage("mission-values");
  return (
    <>
      <PageHeader title={page?.title ?? "About Us"} crumbs={[{ label: "Home", href: "/" }, { label: "About Us" }]} />
      <div className="mx-auto max-w-3xl px-4 py-10">
        {page ? <Prose body={page.body} /> : <p>Content coming soon.</p>}
      </div>
    </>
  );
}
