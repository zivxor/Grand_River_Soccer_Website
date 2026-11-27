import type { AdminPage } from "@/lib/admin-queries";

/** Fields for creating or editing a row in `pages`. */
export default function PageForm({
  action,
  page,
  locked = false,
  submitLabel,
}: {
  action: (formData: FormData) => Promise<void>;
  page?: AdminPage;
  locked?: boolean;
  submitLabel: string;
}) {
  return (
    <form action={action} className="card space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="title">Title</label>
          <input className="input" id="title" name="title" required maxLength={150} defaultValue={page?.title} />
        </div>
        <div>
          <label className="label" htmlFor="slug">Web address (slug)</label>
          <input
            className="input disabled:bg-gray-100"
            id="slug"
            name="slug"
            required
            maxLength={100}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            title="Lowercase letters, numbers and dashes, like refund-policy"
            defaultValue={page?.slug}
            disabled={locked}
          />
          {locked && <input type="hidden" name="slug" value={page?.slug} />}
        </div>
        <div>
          <label className="label" htmlFor="category">Section</label>
          <select className="input disabled:bg-gray-100" id="category" name="category" defaultValue={page?.category ?? "policy"} disabled={locked}>
            <option value="policy">Policies &amp; Guidelines menu</option>
            <option value="general">General (not in a menu, e.g. the waiver)</option>
            <option value="about">About</option>
            <option value="rules">Division rules</option>
          </select>
          {locked && <input type="hidden" name="category" value={page?.category} />}
        </div>
        <div>
          <label className="label" htmlFor="sort_order">Menu order</label>
          <input className="input" id="sort_order" name="sort_order" type="number" defaultValue={page?.sort_order ?? 0} />
        </div>
      </div>
      {locked && (
        <p className="text-sm text-gray-500">The web address and section of this page are fixed because the site links to it directly.</p>
      )}

      <div>
        <label className="label" htmlFor="body">Text</label>
        <textarea className="input min-h-96 font-mono text-sm" id="body" name="body" required defaultValue={page?.body} />
        <p className="mt-2 text-sm text-gray-500">
          Leave a blank line between paragraphs. Start a line with <code>## </code> for a heading
          and <code>- </code> for a bullet point.
        </p>
      </div>
      <button className="btn" type="submit">{submitLabel}</button>
    </form>
  );
}

export const PAGE_ERRORS: Record<string, string> = {
  slug: "The web address can only use lowercase letters, numbers and dashes (like refund-policy).",
  empty: "The title and text can't be empty.",
  category: "Choose a section.",
  taken: "Another page already uses that web address.",
};
