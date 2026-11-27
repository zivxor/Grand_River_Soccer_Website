import Link from "next/link";
import { notFound } from "next/navigation";
import Notice from "@/components/Notice";
import Prose from "@/components/Prose";
import PageForm, { PAGE_ERRORS } from "@/components/admin/PageForm";
import { requireAdmin } from "@/lib/auth";
import { getDivisions } from "@/lib/queries";
import { getPageById } from "@/lib/admin-queries";
import { isLockedSlug, pageUrl } from "@/lib/format";
import { updatePage } from "../actions";

export const metadata = { title: "Edit page" };

export default async function EditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ done?: string; error?: string }>;
}) {
  await requireAdmin();
  const [{ id }, { done, error }] = await Promise.all([params, searchParams]);
  const [page, divisions] = await Promise.all([getPageById(Number(id)), getDivisions()]);
  if (!page) notFound();
  const url = pageUrl(page);

  return (
    <>
      <Link href="/admin/pages" className="text-sm text-brand hover:underline">← All pages</Link>
      <div className="mt-2 mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl uppercase text-brand-dark">{page.title}</h1>
        {url && <Link href={url} className="text-brand hover:underline">View on the site →</Link>}
      </div>

      {done === "saved" && <Notice kind="success">Saved. The change is live.</Notice>}
      {done === "created" && <Notice kind="success">Page created.</Notice>}
      {error && <Notice kind="error">{PAGE_ERRORS[error] ?? "Something went wrong."}</Notice>}

      <PageForm divisions={divisions} action={updatePage.bind(null, page.id)} page={page} locked={isLockedSlug(page.slug)} submitLabel="Save changes" />

      <h2 className="mt-10 mb-3 font-display text-xl uppercase text-brand-dark">How it looks now</h2>
      <div className="card">
        <Prose body={page.body} />
      </div>
    </>
  );
}
