import Link from "next/link";
import Notice from "@/components/Notice";
import PageForm, { PAGE_ERRORS } from "@/components/admin/PageForm";
import { requireAdmin } from "@/lib/auth";
import { getDivisions } from "@/lib/queries";
import { createPage } from "../actions";

export const metadata = { title: "New page" };

export default async function NewPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireAdmin();
  const [{ error }, divisions] = await Promise.all([searchParams, getDivisions()]);

  return (
    <>
      <Link href="/admin/pages" className="text-sm text-brand hover:underline">← All pages</Link>
      <h1 className="mt-2 mb-6 font-display text-3xl uppercase text-brand-dark">New page</h1>
      {error && <Notice kind="error">{PAGE_ERRORS[error] ?? "Something went wrong."}</Notice>}
      <PageForm divisions={divisions} action={createPage} submitLabel="Create page" />
    </>
  );
}
