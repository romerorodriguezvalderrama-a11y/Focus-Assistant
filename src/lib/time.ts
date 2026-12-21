const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export function zonedParts(date: Date, timeZone: string) {
  const safeZone = isValidTimeZone(timeZone) ? timeZone : "UTC";
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: safeZone,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const parts = Object.fromEntries(fmt.formatToParts(date).map((part) => [part.type, part.value]));
  const weekday = WEEKDAYS.indexOf(parts.weekday as (typeof WEEKDAYS)[number]);
  return {
    day: `${parts.year}-${parts.month}-${parts.day}`,
    weekday: weekday === -1 ? 0 : weekday,
    hour: Number(parts.hour),
    minute: Number(parts.minute),
  };
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    Intl.DateTimeFormat("en-US", { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function minutesOf(hhmm: string): number {
  const [hour, minute] = hhmm.split(":").map((part) => Number(part));
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return 0;
  return hour * 60 + minute;
}

export function inQuietHours(now: Date, timeZone: string, start: string, end: string): boolean {
  const parts = zonedParts(now, timeZone);
  const current = parts.hour * 60 + parts.minute;
  const from = minutesOf(start);
  const to = minutesOf(end);
  if (from === to) return false;
  if (from < to) return current >= from && current < to;
  return current >= from || current < to;
}

/** Free keeps today. Plus keeps Monday–Friday of the current work week, and clears Saturday and Sunday. */
export function retentionStart(
  plan: "free" | "plus" | "premium" | "super",
  now: Date,
  timeZone: string,
): Date | "cleared" {
  const parts = zonedParts(now, timeZone);
  if (plan === "free") {
    return startOfZonedDay(parts.day, timeZone);
  }
  if (plan === "premium") {
    return startOfZonedDay(`${parts.day.slice(0, 8)}01`, timeZone);
  }
  if (plan === "super") {
    return startOfZonedDay(shiftDay(parts.day, -180), timeZone);
  }
  if (parts.weekday === 0 || parts.weekday === 6) return "cleared";
  const mondayOffset = parts.weekday - 1;
  const monday = shiftDay(parts.day, -mondayOffset);
  return startOfZonedDay(monday, timeZone);
}

export function weekBounds(day: string, weekday: number): { start: string; end: string } {
  const mondayOffset = weekday === 0 ? -6 : 1 - weekday;
  const start = shiftDay(day, mondayOffset);
  return { start, end: shiftDay(start, 6) };
}

function shiftDay(day: string, delta: number): string {
  const [year, month, date] = day.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, date + delta));
  return utc.toISOString().slice(0, 10);
}

function startOfZonedDay(day: string, timeZone: string): Date {
  const safeZone = isValidTimeZone(timeZone) ? timeZone : "UTC";
  const guess = new Date(`${day}T00:00:00Z`);
  for (let hour = -14; hour <= 14; hour += 1) {
    const candidate = new Date(guess.getTime() + hour * 60 * 60 * 1000);
    const parts = zonedParts(candidate, safeZone);
    if (parts.day === day && parts.hour === 0 && parts.minute === 0) return candidate;
  }
  return new Date(`${day}T00:00:00.000Z`);
}
