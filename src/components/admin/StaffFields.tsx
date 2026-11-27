import type { AdminStaff } from "@/lib/admin-queries";

export default function StaffFields({ person }: { person?: AdminStaff }) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="label" htmlFor="name">Name</label>
          <input className="input" id="name" name="name" required maxLength={100} defaultValue={person?.name} />
        </div>
        <div>
          <label className="label" htmlFor="role">Role</label>
          <input className="input" id="role" name="role" required maxLength={100} placeholder="League Convenor" defaultValue={person?.role} />
        </div>
        <div>
          <label className="label" htmlFor="email">Email (shown publicly)</label>
          <input className="input" id="email" name="email" type="email" maxLength={255} defaultValue={person?.email ?? ""} />
        </div>
        <div>
          <label className="label" htmlFor="sort_order">Order on the page</label>
          <input className="input" id="sort_order" name="sort_order" type="number" defaultValue={person?.sort_order ?? 0} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="photo_url">Photo address</label>
        <input className="input" id="photo_url" name="photo_url" maxLength={500} placeholder="https://… or /staff/jane.jpg" defaultValue={person?.photo_url ?? ""} />
        <p className="mt-1 text-sm text-gray-500">A link to an image online, or a file you&apos;ve put in the site&apos;s <code>public/</code> folder.</p>
      </div>
      <div>
        <label className="label" htmlFor="bio">Bio</label>
        <textarea className="input" id="bio" name="bio" defaultValue={person?.bio ?? ""} />
      </div>
    </>
  );
}

export const STAFF_ERRORS: Record<string, string> = {
  required: "Enter a name and a role.",
  email: "That email doesn't look right.",
  url: "The photo address must start with https:// or /.",
};
