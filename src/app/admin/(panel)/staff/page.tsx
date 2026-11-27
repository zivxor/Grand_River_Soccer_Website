import Link from "next/link";
import Notice from "@/components/Notice";
import StaffFields, { STAFF_ERRORS } from "@/components/admin/StaffFields";
import { requireAdmin } from "@/lib/auth";
import { getAllStaff } from "@/lib/admin-queries";
import { createStaff } from "./actions";

export const metadata = { title: "Staff" };

const DONE: Record<string, string> = { created: "Added.", saved: "Saved.", deleted: "Deleted." };

export default async function StaffPage({
  searchParams,
}: {
  searchParams: Promise<{ done?: string; error?: string }>;
}) {
  await requireAdmin();
  const [{ done, error }, staff] = await Promise.all([searchParams, getAllStaff()]);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl uppercase text-brand-dark">Staff</h1>
        <Link href="/about/team" className="text-brand hover:underline">View Meet the Team →</Link>
      </div>
      {done && DONE[done] && <Notice kind="success">{DONE[done]}</Notice>}
      {error && <Notice kind="error">{STAFF_ERRORS[error] ?? "Something went wrong."}</Notice>}

      {staff.length === 0 ? (
        <div className="card mb-8 text-gray-600">No one on the Meet the Team page yet.</div>
      ) : (
        <div className="card mb-8 divide-y divide-gray-100 p-0">
          {staff.map((s) => (
            <div key={s.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div>
                <span className="font-medium">{s.name}</span>
                <span className="ml-2 text-sm text-gray-600">{s.role}</span>
              </div>
              <Link href={`/admin/staff/${s.id}`} className="text-sm font-medium text-brand hover:underline">Edit</Link>
            </div>
          ))}
        </div>
      )}

      <form action={createStaff} className="card space-y-4">
        <h2 className="font-display text-xl uppercase text-brand-dark">Add someone</h2>
        <StaffFields />
        <button className="btn" type="submit">Add</button>
      </form>
    </>
  );
}
