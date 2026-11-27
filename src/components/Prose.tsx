import type { ReactNode } from "react";

// Emails and web addresses in page text become links. Still plain text: nothing
// from the database is ever treated as HTML.
const LINKABLE = /([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})|(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g;

function linkify(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINKABLE)) {
    const i = m.index ?? 0;
    if (i > last) out.push(text.slice(last, i));
    const [whole, email] = m;
    out.push(
      <a key={i} href={email ? `mailto:${email}` : whole} className="text-brand underline hover:text-brand-dark">
        {whole}
      </a>,
    );
    last = i + whole.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/**
 * Renders page text stored in the `pages` table.
 * Format: blank line between paragraphs, "## " starts a heading, "- " starts a list item.
 * Plain text only (no HTML), so content from the database can't inject scripts.
 */
export default function Prose({ body }: { body: string }) {
  const blocks = body.replace(/\r\n/g, "\n").trim().split(/\n\s*\n/);

  return (
    <div className="space-y-4 leading-relaxed text-gray-700">
      {blocks.map((block, i) => {
        if (block.startsWith("## ")) {
          return (
            <h2 key={i} className="pt-2 font-display text-2xl text-brand-dark">
              {block.slice(3)}
            </h2>
          );
        }
        const lines = block.split("\n");
        if (lines.every((l) => l.trim().startsWith("- "))) {
          return (
            <ul key={i} className="list-disc space-y-1 pl-6">
              {lines.map((l, j) => (
                <li key={j}>{linkify(l.trim().slice(2))}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="whitespace-pre-line">
            {linkify(block)}
          </p>
        );
      })}
    </div>
  );
}
