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
                <li key={j}>{l.trim().slice(2)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="whitespace-pre-line">
            {block}
          </p>
        );
      })}
    </div>
  );
}
