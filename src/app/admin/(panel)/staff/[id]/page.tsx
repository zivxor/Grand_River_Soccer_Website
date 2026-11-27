import Link from "next/link";
import { notFound } from "next/navigation";
import Notice from "@/components/Notice";
import ConfirmButton from "@/components/admin/ConfirmButton";
import StaffFields, { STAFF_ERRORS } from "@/components/admin/StaffFields";
import { requireAdmin } from "@/lib/auth";
import { getStaffMember } from "@/lib/admin-queries";
import { deleteStaff, updateStaff } from "../actions";

export const metadata = { title: "Edit staff" };

export default async function EditStaffPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdmin();
  const [{ id }, { error }] = await Promise.all([params, searchParams]);
  const person = await getStaffMember(Number(id));
  if (!person) notFound();

  return (
    <>
      <Link href="/admin/staff" className="text-sm text-brand hover:underline">← All staff</Link>
      <h1 className="mt-2 mb-6 font-display text-3xl uppercase text-brand-dark">{person.name}</h1>
      {error && <Notice kind="error">{STAFF_ERRORS[error] ?? "Something went wrong."}</Notice>}

      <form action={updateStaff.bind(null, person.id)} className="card mb-6 space-y-4">
        <StaffFields person={person} />
        <button className="btn" type="submit">Save</button>
      </form>
      <form action={deleteStaff.bind(null, person.id)}>
        <ConfirmButton message={`Remove ${person.name} from Meet the Team?`}>Delete</ConfirmButton>
      </form>
    </>
  );
}
