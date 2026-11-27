const TZ = "America/Toronto";

export function fmtDate(d: Date | string) {
  return new Date(d).toLocaleDateString("en-CA", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: TZ,
  });
}

/** A DATE column ("YYYY-MM-DD") → "Mon, Jan 4". No timezone shift: it's a calendar day. */
export function fmtDay(day: string) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-CA", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export function fmtTime(d: Date | string) {
  return new Date(d).toLocaleTimeString("en-CA", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: TZ,
  });
}

export function fmtFee(cents: number | null) {
  return cents == null ? null : `$${(cents / 100).toFixed(2)}`;
}

/** "Tuesday · 7v7 · Premier" */
export function leagueMeta(l: { day_of_week: string | null; format: string; tier: string | null }) {
  return [l.day_of_week, l.format, l.tier].filter(Boolean).join(" · ");
}

/** Date → "YYYY-MM-DDTHH:mm" in league time, for <input type="datetime-local">. */
export function toDateTimeInput(d: Date | string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(d));
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** "YYYY-MM-DDTHH:mm" typed in league time → Date (or null), whatever the server's timezone. */
export function fromDateTimeInput(s: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(s);
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const wanted = Date.UTC(y, mo - 1, d, h, mi);
  // Nudge the instant until it reads as the wanted wall-clock time in league time.
  // Two passes cover the hour that daylight saving moves.
  let t = wanted;
  for (let i = 0; i < 2; i++) t += wanted - Date.parse(`${toDateTimeInput(new Date(t))}:00Z`);
  return new Date(t);
}

/** Public URL a `pages` row is shown at, if any. */
export function pageUrl(p: { slug: string; category: string; division_slug?: string | null }) {
  if (p.category === "division") return p.division_slug ? `/divisions/${p.division_slug}/info/${p.slug}` : null;
  if (p.slug === "mission-values") return "/about";
  if (p.slug === "contact") return "/about/contact";
  if (p.category === "rules" && p.slug.startsWith("rules-")) return `/divisions/${p.slug.slice(6)}/rules`;
  if (p.category === "policy" || p.category === "general") return `/policies/${p.slug}`;
  return null;
}

/** Slugs the site code looks up directly. Renaming one would break its page. */
export function isLockedSlug(slug: string) {
  return ["mission-values", "contact", "waiver", "refund-policy"].includes(slug) || slug.startsWith("rules-");
}
