import { notFound } from "next/navigation";
import PageHeader from "@/components/PageHeader";
import Prose from "@/components/Prose";
import { getPage } from "@/lib/queries";

type Props = { params: Promise<{ slug: string }> };

// Policy pages plus the waiver (a "general" page linked from registration)
const ALLOWED = new Set(["policy", "general"]);

export async function generateMetadata({ params }: Props) {
  const page = await getPage((await params).slug);
  return { title: page?.title ?? "Policy" };
}

export default async function PolicyPage({ params }: Props) {
  const page = await getPage((await params).slug);
  if (!page || !ALLOWED.has(page.category)) notFound();

  return (
    <>
      <PageHeader
        title={page.title}
        subtitle={`Last updated ${new Date(page.updated_at).toLocaleDateString("en-CA", { dateStyle: "long" })}`}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Policies & Guidelines", href: "/policies" },
          { label: page.title },
        ]}
      />
      <div className="mx-auto max-w-3xl px-4 py-10">
        <Prose body={page.body} />
      </div>
    </>
  );
}
