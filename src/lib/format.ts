const TZ = "America/Toronto";

export function fmtDate(d: Date | string) {
  return new Date(d).toLocaleDateString("en-CA", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: TZ,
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
