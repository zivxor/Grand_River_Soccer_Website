import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getAllPages } from "@/lib/admin-queries";
import { fmtDate, pageUrl } from "@/lib/format";

export const metadata = { title: "Page text" };

const SECTION: Record<string, string> = {
  about: "About",
  rules: "Division rules",
  policy: "Policies",
  division: "Division menu",
  general: "General",
};

export default async function PagesList() {
  await requireAdmin();
  const pages = await getAllPages();

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl uppercase text-brand-dark">Page text</h1>
        <Link href="/admin/pages/new" className="btn">New page</Link>
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-3">Page</th>
              <th className="px-4 py-3">Section</th>
              <th className="px-4 py-3">Last edited</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {pages.map((p) => {
              const url = pageUrl(p);
              return (
                <tr key={p.id}>
                  <td className="px-4 py-3 font-medium">{p.title}</td>
                  <td className="px-4 py-3 text-gray-600">{SECTION[p.category]}</td>
                  <td className="px-4 py-3 text-gray-600">{fmtDate(p.updated_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-4">
                      {url && <Link href={url} className="text-gray-600 hover:underline">View</Link>}
                      <Link href={`/admin/pages/${p.id}`} className="font-medium text-brand hover:underline">Edit</Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
