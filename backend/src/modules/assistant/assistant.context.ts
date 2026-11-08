import { and, asc, eq, gt, inArray, lt } from "drizzle-orm";
import type { AppDatabase } from "../../db/index.js";
import { buildings, floors, reservations, rooms } from "../../db/schema.js";
import type { RoomType } from "../../db/schema.js";
import { campusNow, utcToWall, wallToUtc } from "../../lib/campusTime.js";
import { listMyReservations } from "../reservations/reservations.service.js";
import {
  BOOKING_HORIZON_DAYS,
  DAY_END_MINUTES,
  END_OF_DAY_LABEL,
  MIN_DURATION_MINUTES,
  SNAP_MINUTES,
  listDatesInRange,
} from "../reservations/reservations.time.js";

/** Na ile dni do przodu (od dziś) podajemy modelowi wolne okna. */
export const CONTEXT_DAYS = 14;

/**
 * Baza nie przechowuje pojemności - to dane pomocnicze per slot SVG
 * (kopia SLOT_DETAILS z frontend/src/services/campusApi.ts).
 */
const SLOT_CAPACITY: Record<string, number> = {
  "slot-1": 60,
  "slot-2": 30,
  "slot-3": 25,
  "slot-4": 20,
  "slot-5": 15,
  "slot-6": 28,
};

export interface BookableRoom {
  id: string;
  signature: string;
  name: string;
  roomType: RoomType;
  buildingCode: string;
  floor: number;
  capacity: number | null;
  description: string | null;
}

export interface Interval {
  /** minuty od północy dnia, [start, end) */
  start: number;
  end: number;
}

export const minutesToLabel = (minutes: number): string => {
  if (minutes >= DAY_END_MINUTES) return END_OF_DAY_LABEL;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
};

export const labelToMinutes = (label: string): number => {
  if (label === END_OF_DAY_LABEL) return DAY_END_MINUTES;
  const [h, m] = label.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

/**
 * Wolne okna w dobie: dopełnienie zajętych przedziałów, od `fromMinute`
 * (zaokrąglone w górę do kwadransa), tylko okna >= `minDuration`.
 */
export function findFreeWindows(
  busy: readonly Interval[],
  options: { fromMinute?: number; minDuration?: number } = {},
): Interval[] {
  const minDuration = options.minDuration ?? MIN_DURATION_MINUTES;
  const from = Math.min(
    DAY_END_MINUTES,
    Math.ceil((options.fromMinute ?? 0) / SNAP_MINUTES) * SNAP_MINUTES,
  );
  const sorted = [...busy].sort((a, b) => a.start - b.start);

  const windows: Interval[] = [];
  let cursor = from;
  for (const interval of sorted) {
    if (interval.end <= cursor) continue;
    if (interval.start > cursor) {
      windows.push({ start: cursor, end: Math.min(interval.start, DAY_END_MINUTES) });
    }
    cursor = Math.max(cursor, interval.end);
    if (cursor >= DAY_END_MINUTES) break;
  }
  if (cursor < DAY_END_MINUTES) {
    windows.push({ start: cursor, end: DAY_END_MINUTES });
  }
  return windows.filter((w) => w.end - w.start >= minDuration);
}

/** Zajęte przedziały (minuty) w danej dobie kampusu, z przycięciem do doby. */
export function busyForDate(
  rows: readonly { startTime: string; endTime: string }[],
  date: string,
): Interval[] {
  const result: Interval[] = [];
  for (const row of rows) {
    const start = utcToWall(row.startTime);
    const end = utcToWall(row.endTime);
    if (start.date > date || end.date < date) continue;
    const startMin = start.date < date ? 0 : start.minutes;
    // Koniec o północy następnego dnia (lub później) = koniec doby.
    const endMin = end.date > date ? DAY_END_MINUTES : end.minutes;
    if (endMin > startMin) result.push({ start: startMin, end: endMin });
  }
  return result;
}

export function listBookableRooms(database: AppDatabase): BookableRoom[] {
  return database
    .select({
      id: rooms.id,
      signature: rooms.signature,
      name: rooms.name,
      roomType: rooms.roomType,
      svgId: rooms.svgId,
      description: rooms.description,
      buildingCode: buildings.code,
      floor: floors.level,
    })
    .from(rooms)
    .innerJoin(floors, eq(rooms.floorId, floors.id))
    .innerJoin(buildings, eq(floors.buildingId, buildings.id))
    .where(eq(rooms.isPlaceholder, false))
    .orderBy(asc(buildings.code), asc(floors.level), asc(rooms.signature))
    .all()
    .map(({ svgId, ...room }) => ({
      ...room,
      capacity: SLOT_CAPACITY[svgId] ?? null,
    }));
}

const addDays = (date: string, days: number): string => {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
};

const clip = (text: string | null | undefined, max: number): string =>
  (text ?? "").replace(/\s+/g, " ").trim().slice(0, max);

export interface UiContext {
  roomId: string | null;
  date: string;
  start: string;
  end: string;
}

export interface AssistantContext {
  rooms: BookableRoom[];
  /** Tekst kontekstu wstrzykiwany do promptu. */
  text: string;
}

/**
 * Buduje kontekst dla modelu. Wolne okna liczy backend (model nie liczy
 * przedziałów). Cudze rezerwacje nie trafiają do modelu - widać tylko
 * wynikowe wolne okna; własne rezerwacje użytkownika mają id do zmian.
 */
export function buildAssistantContext(
  database: AppDatabase,
  params: { userId: string; ui: UiContext; now?: Date },
): AssistantContext {
  const now = params.now ?? new Date();
  const wallNow = campusNow(now);
  const bookable = listBookableRooms(database);

  const lastDate = addDays(wallNow.date, CONTEXT_DAYS - 1);
  const dates = listDatesInRange(wallNow.date, lastDate) ?? [];
  const fromIso = wallToUtc(wallNow.date, "00:00") ?? now.toISOString();
  const toIso = wallToUtc(addDays(lastDate, 1), "00:00") ?? fromIso;

  const reservationRows =
    bookable.length === 0
      ? []
      : database
          .select({
            roomId: reservations.roomId,
            startTime: reservations.startTime,
            endTime: reservations.endTime,
          })
          .from(reservations)
          .where(
            and(
              inArray(
                reservations.roomId,
                bookable.map((r) => r.id),
              ),
              gt(reservations.endTime, fromIso),
              lt(reservations.startTime, toIso),
            ),
          )
          .all();

  const catalog = bookable.map((room) => {
    const roomRows = reservationRows.filter((r) => r.roomId === room.id);
    const free: Record<string, string[]> = {};
    for (const date of dates) {
      const windows = findFreeWindows(busyForDate(roomRows, date), {
        fromMinute: date === wallNow.date ? wallNow.minutes + 1 : 0,
      });
      free[date] = windows.map(
        (w) => `${minutesToLabel(w.start)}-${minutesToLabel(w.end)}`,
      );
    }
    return {
      signature: room.signature,
      name: room.name,
      roomType: room.roomType,
      building: room.buildingCode,
      floor: room.floor,
      capacity: room.capacity,
      description: clip(room.description, 120) || undefined,
      freeWindows: free,
    };
  });

  const mine = listMyReservations(database, params.userId, now.toISOString()).map(
    (row) => {
      const start = utcToWall(row.startTime);
      const end = utcToWall(row.endTime);
      return {
        reservationId: row.id,
        room: row.roomSignature,
        date: start.date,
        start: start.time,
        end: end.date === start.date ? end.time : END_OF_DAY_LABEL,
        title: clip(row.title, 80),
      };
    },
  );

  const selectedRoom = params.ui.roomId
    ? bookable.find((r) => r.id === params.ui.roomId)
    : undefined;

  const payload = {
    now: { date: wallNow.date, time: wallNow.time, timeZone: "Europe/Warsaw" },
    limits: {
      horizonDays: BOOKING_HORIZON_DAYS,
      stepMinutes: SNAP_MINUTES,
      minDurationMinutes: MIN_DURATION_MINUTES,
      endOfDayLabel: END_OF_DAY_LABEL,
      freeWindowsCoverDays: CONTEXT_DAYS,
    },
    uiSelection: {
      room: selectedRoom?.signature ?? null,
      date: params.ui.date,
      start: params.ui.start,
      end: params.ui.end,
    },
    myReservations: mine,
    rooms: catalog,
  };

  return { rooms: bookable, text: JSON.stringify(payload) };
}
