// Czas kampusu (Europe/Warsaw). Ten plik jest kopiowany 1:1 do
// frontend/src/lib/campusTime.ts - zmieniając go, zmień oba.

export const CAMPUS_TIME_ZONE = "Europe/Warsaw";

const formatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: CAMPUS_TIME_ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

export interface WallTime {
  /** YYYY-MM-DD w czasie kampusu */
  date: string;
  /** HH:mm w czasie kampusu */
  time: string;
  /** minuty od północy w czasie kampusu */
  minutes: number;
}

const pad = (value: number): string => value.toString().padStart(2, "0");

interface WallParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

function wallParts(utcMs: number): WallParts {
  const raw: Record<string, number> = {};
  for (const part of formatter.formatToParts(new Date(utcMs))) {
    if (part.type !== "literal") raw[part.type] = Number(part.value);
  }
  return {
    year: raw.year ?? 1970,
    month: raw.month ?? 1,
    day: raw.day ?? 1,
    // Niektóre środowiska zwracają 24 dla północy mimo h23.
    hour: (raw.hour ?? 0) % 24,
    minute: raw.minute ?? 0,
    second: raw.second ?? 0,
  };
}

/** Różnica (ms) między czasem ściennym kampusu a UTC w danym momencie. */
function offsetMs(utcMs: number): number {
  const p = wallParts(utcMs);
  const wallAsUtc = Date.UTC(
    p.year,
    p.month - 1,
    p.day,
    p.hour,
    p.minute,
    p.second,
  );
  return wallAsUtc - Math.floor(utcMs / 1000) * 1000;
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^(\d{2}):(\d{2})$/;

/**
 * Czas ścienny kampusu ("2026-10-28", "08:00") -> ISO UTC (...SSSZ).
 * Zwraca null dla niepoprawnej daty/godziny.
 */
export function wallToUtc(date: string, time: string): string | null {
  const d = DATE_RE.exec(date);
  const t = TIME_RE.exec(time);
  if (!d || !t) return null;

  const [year, month, day] = [Number(d[1]), Number(d[2]), Number(d[3])];
  const [hour, minute] = [Number(t[1]), Number(t[2])];
  if (hour > 23 || minute > 59) return null;

  const guess = Date.UTC(year, month - 1, day, hour, minute);
  if (new Date(guess).getUTCDate() !== day) return null; // np. 2026-02-31

  const firstOffset = offsetMs(guess);
  let utc = guess - firstOffset;
  const secondOffset = offsetMs(utc);
  if (secondOffset !== firstOffset) utc = guess - secondOffset;

  return new Date(utc).toISOString();
}

/** ISO UTC (lub Date) -> data i godzina w czasie kampusu. */
export function utcToWall(value: string | Date): WallTime {
  const ms = typeof value === "string" ? Date.parse(value) : value.getTime();
  const p = wallParts(ms);
  return {
    date: `${p.year}-${pad(p.month)}-${pad(p.day)}`,
    time: `${pad(p.hour)}:${pad(p.minute)}`,
    minutes: p.hour * 60 + p.minute,
  };
}

export function campusNow(now: Date = new Date()): WallTime {
  return utcToWall(now);
}

export function campusToday(now: Date = new Date()): string {
  return campusNow(now).date;
}
