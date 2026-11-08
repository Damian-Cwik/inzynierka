import { and, asc, eq, gt, lt, ne } from "drizzle-orm";
import type { AppDatabase } from "../../db/index.js";
import { reservations, rooms } from "../../db/schema.js";
import type { AppRole } from "../../db/schema.js";

export interface ReservationRow {
  id: string;
  roomId: string;
  startTime: string;
  endTime: string;
  title: string;
}

export interface ReservationSlot {
  startTime: string;
  endTime: string;
}

export interface CreateReservationsInput {
  userId: string;
  roomId: string;
  slots: ReservationSlot[];
  title: string;
}

export type CreateReservationsResult =
  | ReservationRow[]
  | "ROOM_NOT_FOUND"
  | "ROOM_NOT_BOOKABLE"
  | "SLOT_TAKEN";

/**
 * Tworzy rezerwacje (jeden przedział na każdy dzień zakresu) w jednej,
 * synchronicznej transakcji (BEGIN IMMEDIATE). Wszystko albo nic: jeśli
 * którykolwiek przedział koliduje, nie zapisujemy żadnego.
 *
 * Uwaga: w callbacku NIE wolno używać `await` - better-sqlite3 jest
 * synchroniczny i rzuci błędem. Hashowanie, I/O itp. robimy przed transakcją.
 */
export function createReservations(
  database: AppDatabase,
  input: CreateReservationsInput,
): CreateReservationsResult {
  return database.transaction(
    (tx): CreateReservationsResult => {
      const room = tx
        .select({ id: rooms.id, isPlaceholder: rooms.isPlaceholder })
        .from(rooms)
        .where(eq(rooms.id, input.roomId))
        .get();
      if (!room) return "ROOM_NOT_FOUND";
      if (room.isPlaceholder) return "ROOM_NOT_BOOKABLE";

      // Nakładanie: existing.start < new.end AND existing.end > new.start
      for (const slot of input.slots) {
        const conflict = tx
          .select({ id: reservations.id })
          .from(reservations)
          .where(
            and(
              eq(reservations.roomId, input.roomId),
              lt(reservations.startTime, slot.endTime),
              gt(reservations.endTime, slot.startTime),
            ),
          )
          .limit(1)
          .get();
        if (conflict) return "SLOT_TAKEN";
      }

      return input.slots.map((slot) =>
        tx
          .insert(reservations)
          .values({
            userId: input.userId,
            roomId: input.roomId,
            startTime: slot.startTime,
            endTime: slot.endTime,
            title: input.title,
          })
          .returning({
            id: reservations.id,
            roomId: reservations.roomId,
            startTime: reservations.startTime,
            endTime: reservations.endTime,
            title: reservations.title,
          })
          .get(),
      );
    },
    { behavior: "immediate" },
  );
}

export interface CreateReservationInput {
  userId: string;
  roomId: string;
  startTime: string;
  endTime: string;
  title: string;
}

export type CreateReservationResult =
  | ReservationRow
  | "ROOM_NOT_FOUND"
  | "ROOM_NOT_BOOKABLE"
  | "SLOT_TAKEN";

/** Pojedyncza rezerwacja (wariant dla jednego przedziału). */
export function createReservation(
  database: AppDatabase,
  input: CreateReservationInput,
): CreateReservationResult {
  const result = createReservations(database, {
    userId: input.userId,
    roomId: input.roomId,
    slots: [{ startTime: input.startTime, endTime: input.endTime }],
    title: input.title,
  });
  if (!Array.isArray(result)) return result;
  return result[0] as ReservationRow;
}

export interface MyReservationRow extends ReservationRow {
  roomSignature: string;
  roomName: string;
}

/** Aktywne i przyszłe rezerwacje użytkownika (end > now). */
export function listMyReservations(
  database: AppDatabase,
  userId: string,
  nowIso: string,
): MyReservationRow[] {
  return database
    .select({
      id: reservations.id,
      roomId: reservations.roomId,
      startTime: reservations.startTime,
      endTime: reservations.endTime,
      title: reservations.title,
      roomSignature: rooms.signature,
      roomName: rooms.name,
    })
    .from(reservations)
    .innerJoin(rooms, eq(reservations.roomId, rooms.id))
    .where(and(eq(reservations.userId, userId), gt(reservations.endTime, nowIso)))
    .orderBy(asc(reservations.startTime))
    .all();
}

/**
 * Czy w sali istnieje rezerwacja nakładająca się na przedział
 * (existing.start < end AND existing.end > start). `excludeId` pomija
 * wskazaną rezerwację (przy jej edycji).
 */
export function hasConflict(
  database: Pick<AppDatabase, "select">,
  roomId: string,
  startTime: string,
  endTime: string,
  excludeId?: string,
): boolean {
  const conditions = [
    eq(reservations.roomId, roomId),
    lt(reservations.startTime, endTime),
    gt(reservations.endTime, startTime),
  ];
  if (excludeId) conditions.push(ne(reservations.id, excludeId));
  const row = database
    .select({ id: reservations.id })
    .from(reservations)
    .where(and(...conditions))
    .limit(1)
    .get();
  return row !== undefined;
}

export interface UpdateReservationInput {
  roomId: string;
  startTime: string;
  endTime: string;
  title?: string;
}

export type UpdateReservationResult =
  | ReservationRow
  | "NOT_FOUND"
  | "FORBIDDEN"
  | "ROOM_NOT_FOUND"
  | "ROOM_NOT_BOOKABLE"
  | "SLOT_TAKEN";

/**
 * Zmienia salę/termin (i opcjonalnie tytuł) rezerwacji w jednej transakcji.
 * Przy kolizji nic się nie zmienia (rezerwacja zostaje w starym terminie).
 */
export function updateReservation(
  database: AppDatabase,
  id: string,
  input: UpdateReservationInput,
  actor: { userId: string; role: AppRole },
): UpdateReservationResult {
  return database.transaction(
    (tx): UpdateReservationResult => {
      const existing = tx
        .select({ userId: reservations.userId })
        .from(reservations)
        .where(eq(reservations.id, id))
        .get();
      if (!existing) return "NOT_FOUND";
      if (existing.userId !== actor.userId && actor.role !== "ADMIN") {
        return "FORBIDDEN";
      }

      const room = tx
        .select({ id: rooms.id, isPlaceholder: rooms.isPlaceholder })
        .from(rooms)
        .where(eq(rooms.id, input.roomId))
        .get();
      if (!room) return "ROOM_NOT_FOUND";
      if (room.isPlaceholder) return "ROOM_NOT_BOOKABLE";

      if (hasConflict(tx, input.roomId, input.startTime, input.endTime, id)) {
        return "SLOT_TAKEN";
      }

      return tx
        .update(reservations)
        .set({
          roomId: input.roomId,
          startTime: input.startTime,
          endTime: input.endTime,
          ...(input.title !== undefined ? { title: input.title } : {}),
        })
        .where(eq(reservations.id, id))
        .returning({
          id: reservations.id,
          roomId: reservations.roomId,
          startTime: reservations.startTime,
          endTime: reservations.endTime,
          title: reservations.title,
        })
        .get();
    },
    { behavior: "immediate" },
  );
}

export type DeleteReservationResult = "NOT_FOUND" | "FORBIDDEN" | "DELETED";

export function deleteReservation(
  database: AppDatabase,
  id: string,
  actor: { userId: string; role: AppRole },
): DeleteReservationResult {
  return database.transaction(
    (tx): DeleteReservationResult => {
      const row = tx
        .select({ userId: reservations.userId })
        .from(reservations)
        .where(eq(reservations.id, id))
        .get();
      if (!row) return "NOT_FOUND";
      if (row.userId !== actor.userId && actor.role !== "ADMIN") {
        return "FORBIDDEN";
      }
      tx.delete(reservations).where(eq(reservations.id, id)).run();
      return "DELETED";
    },
    { behavior: "immediate" },
  );
}
