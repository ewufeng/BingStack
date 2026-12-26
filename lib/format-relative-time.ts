const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;
const relativeTimeLimit = 30 * day;

export function formatRelativeTime(value: string | Date, now: number): string {
  const date = value instanceof Date ? value : new Date(value);
  const timestamp = date.getTime();
  if (!Number.isFinite(timestamp)) return "Date unavailable";

  const elapsed = Math.max(0, now - timestamp);
  if (elapsed >= relativeTimeLimit) {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: date.getFullYear() === new Date(now).getFullYear() ? undefined : "numeric",
    }).format(date);
  }

  if (elapsed < minute) return "just now";
  if (elapsed < hour) return pluralized(Math.floor(elapsed / minute), "minute");
  if (elapsed < day) return pluralized(Math.floor(elapsed / hour), "hour");
  return pluralized(Math.floor(elapsed / day), "day");
}

function pluralized(count: number, unit: string) {
  return `${count} ${unit}${count === 1 ? "" : "s"} ago`;
}
