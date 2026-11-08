import { utcToWall, wallToUtc } from "../../lib/campusTime.js";

export const BOOKING_HORIZON_DAYS = 90;
export const DAY_START_MINUTES = 8 * 60;
export const DAY_END_MINUTES = 18 * 60;
export const SNAP_MINUTES = 15;
export const MIN_DURATION_MINUTES = 15;
export const MAX_DURATION_MINUTES = 240;

const DAY_MS = 24 * 60 * 60 * 1000;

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

/**
 * Waliduje przedział w czasie kampusu (Europe/Warsaw) i zamienia go na ISO UTC.
 * Walidacja okna działa przed konwersją, więc godziny z przestawienia zegara
 * (02:00-03:00) nigdy nie trafiają do wallToUtc.
 */
export function resolveReservationTime(
  input: { date: string; start: string; end: string },
  now: Date = new Date(),
): ReservationTimeResult {
  const start = toMinutes(input.start);
  const end = toMinutes(input.end);
  if (start === null || end === null) {
    return { ok: false, reason: "Niepoprawny format godziny" };
  }
  if (start < DAY_START_MINUTES || end > DAY_END_MINUTES) {
    return { ok: false, reason: "Rezerwacje są możliwe w godzinach 08:00-18:00" };
  }
  if (start % SNAP_MINUTES !== 0 || end % SNAP_MINUTES !== 0) {
    return { ok: false, reason: "Godziny muszą być wielokrotnością 15 minut" };
  }
  const duration = end - start;
  if (duration < MIN_DURATION_MINUTES || duration > MAX_DURATION_MINUTES) {
    return { ok: false, reason: "Rezerwacja musi trwać od 15 minut do 4 godzin" };
  }

  const startTime = wallToUtc(input.date, input.start);
  const endTime = wallToUtc(input.date, input.end);
  if (!startTime || !endTime || utcToWall(startTime).date !== input.date) {
    return { ok: false, reason: "Niepoprawna data" };
  }

  const startMs = Date.parse(startTime);
  if (startMs < now.getTime()) {
    return { ok: false, reason: "Nie można rezerwować w przeszłości" };
  }
  if (startMs > now.getTime() + BOOKING_HORIZON_DAYS * DAY_MS) {
    return {
      ok: false,
      reason: `Rezerwacje są możliwe do ${BOOKING_HORIZON_DAYS} dni w przód`,
    };
  }

  return { ok: true, startTime, endTime };
}
