import type { AppRole } from "../../db/schema.js";
import { utcToWall, wallToUtc } from "../../lib/campusTime.js";
import {
  LECTURER_HORIZON_MONTHS,
  bookingHorizonLimit,
} from "../../lib/permissions.js";

export const MAX_RANGE_DAYS = 31;
export const DAY_START_MINUTES = 0;
/** Koniec doby (00:00 dnia następnego). W API zapisywany jako "23:59". */
export const DAY_END_MINUTES = 24 * 60;
export const END_OF_DAY_LABEL = "23:59";
export const SNAP_MINUTES = 15;
export const MIN_DURATION_MINUTES = 15;

export type ReservationTimeResult =
  | { ok: true; startTime: string; endTime: string }
  | { ok: false; reason: string };

const toMinutes = (time: string): number | null => {
  const match = /^(\d{2}):(\d{2})$/.exec(time);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
};

/** Następny dzień kalendarzowy dla YYYY-MM-DD (null dla niepoprawnej daty). */
const nextDate = (date: string): string | null => {
  if (wallToUtc(date, "00:00") === null) return null;
  const [year, month, day] = date.split("-").map(Number) as [number, number, number];
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  return next.toISOString().slice(0, 10);
};

/**
 * Lista dat (YYYY-MM-DD) od `from` do `to` włącznie.
 * Zwraca null, gdy któraś z dat jest niepoprawna lub `to` < `from`.
 */
export function listDatesInRange(from: string, to: string): string[] | null {
  if (wallToUtc(from, "00:00") === null || wallToUtc(to, "00:00") === null) {
    return null;
  }
  if (to < from) return null;
  const dates: string[] = [];
  let current: string | null = from;
  while (current !== null && current <= to) {
    dates.push(current);
    current = nextDate(current);
  }
  return dates;
}

/**
 * Waliduje przedział w czasie kampusu (Europe/Warsaw) i zamienia go na ISO UTC.
 * Koniec "23:59" oznacza koniec doby (00:00 dnia następnego).
 */
export function resolveReservationTime(
  input: { date: string; start: string; end: string },
  now: Date = new Date(),
  role: AppRole = "LECTURER",
): ReservationTimeResult {
  const start = toMinutes(input.start);
  const rawEnd = toMinutes(input.end);
  if (start === null || rawEnd === null) {
    return { ok: false, reason: "Niepoprawny format godziny" };
  }
  const end =
    rawEnd === DAY_END_MINUTES - 1 ? DAY_END_MINUTES : rawEnd;

  if (start < DAY_START_MINUTES || end > DAY_END_MINUTES) {
    return { ok: false, reason: "Rezerwacje są możliwe w godzinach 00:00-23:59" };
  }
  if (start % SNAP_MINUTES !== 0 || end % SNAP_MINUTES !== 0) {
    return { ok: false, reason: "Godziny muszą być wielokrotnością 15 minut" };
  }
  const duration = end - start;
  if (duration < MIN_DURATION_MINUTES) {
    return { ok: false, reason: "Rezerwacja musi trwać minimum 15 minut" };
  }

  const startTime = wallToUtc(input.date, input.start);
  const endDay = end === DAY_END_MINUTES ? nextDate(input.date) : input.date;
  const endTime =
    endDay === null
      ? null
      : wallToUtc(endDay, end === DAY_END_MINUTES ? "00:00" : input.end);
  if (!startTime || !endTime || utcToWall(startTime).date !== input.date) {
    return { ok: false, reason: "Niepoprawna data" };
  }

  const startMs = Date.parse(startTime);
  if (startMs < now.getTime()) {
    return { ok: false, reason: "Nie można rezerwować w przeszłości" };
  }
  const limit = bookingHorizonLimit(role, now);
  if (limit !== null && startMs > limit.getTime()) {
    return {
      ok: false,
      reason: `Rezerwacje są możliwe do ${LECTURER_HORIZON_MONTHS} miesięcy w przód`,
    };
  }

  return { ok: true, startTime, endTime };
}
