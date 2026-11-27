// Read and clean values from admin form submissions.

/** Trimmed text ("" if missing). */
export const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

/** Trimmed text, or null if empty. */
export const optText = (fd: FormData, key: string) => text(fd, key) || null;

/** Whole number, or null if empty. NaN if typed but not a whole number ≥ 0. */
export function optInt(fd: FormData, key: string) {
  const v = text(fd, key);
  if (!v) return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 ? n : NaN;
}

/** An id from a <select>, or null. */
export const optId = (fd: FormData, key: string) => Number(fd.get(key)) || null;

/** "12.50" → 1250 cents, null if empty, NaN if not a valid amount. */
export function dollarsToCents(fd: FormData, key: string) {
  const v = text(fd, key).replace(/^\$/, "");
  if (!v) return null;
  return /^\d+(\.\d{1,2})?$/.test(v) ? Math.round(Number(v) * 100) : NaN;
}

/** "YYYY-MM-DD" from <input type="date">, null if empty, undefined if malformed. */
export function optDate(fd: FormData, key: string) {
  const v = text(fd, key);
  if (!v) return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined;
}

/**
 * A link or image address, or null if empty. Only http(s) URLs and site paths are
 * allowed, so nobody can save a javascript: link that runs when a visitor clicks it.
 * Returns undefined if the address isn't allowed.
 */
export function optUrl(fd: FormData, key: string) {
  const v = text(fd, key);
  if (!v) return null;
  if (v.startsWith("/") && !v.startsWith("//")) return v;
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:" ? v : undefined;
  } catch {
    return undefined;
  }
}

export const isSlug = (s: string) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s);

/** "Winter 2027" → "winter-2027" */
export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** MySQL error code, e.g. "ER_DUP_ENTRY". */
export const dbErrorCode = (err: unknown) => (err as { code?: string })?.code;

