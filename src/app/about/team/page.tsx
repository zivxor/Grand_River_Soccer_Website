import PageHeader from "@/components/PageHeader";
import { getStaff } from "@/lib/queries";

export const metadata = { title: "Meet the Team" };

export default async function TeamPage() {
  const staff = await getStaff();
  return (
    <>
      <PageHeader
        title="Meet the Team"
        subtitle="The people who keep the league running."
        crumbs={[{ label: "Home", href: "/" }, { label: "About Us", href: "/about" }, { label: "Meet the Team" }]}
      />
      <div className="mx-auto max-w-6xl px-4 py-10">
        {staff.length === 0 ? (
          <p className="text-gray-500">Staff profiles coming soon.</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {staff.map((s) => (
              <div key={s.id} className="card text-center">
                {s.photo_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.photo_url} alt={s.name} className="mx-auto mb-4 h-28 w-28 rounded-full object-cover" />
                ) : (
                  <div className="mx-auto mb-4 flex h-28 w-28 items-center justify-center rounded-full bg-brand-light font-display text-3xl text-brand">
                    {s.name.charAt(0)}
                  </div>
                )}
                <h2 className="text-lg font-semibold">{s.name}</h2>
                <p className="text-sm font-medium text-brand">{s.role}</p>
                {s.bio && <p className="mt-3 text-sm text-gray-600">{s.bio}</p>}
                {s.email && (
                  <a href={`mailto:${s.email}`} className="mt-3 inline-block text-sm text-brand hover:underline">
                    {s.email}
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
