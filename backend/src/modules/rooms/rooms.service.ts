import { and, asc, eq, gt, inArray, lt } from "drizzle-orm";
import type { AppDatabase } from "../../db/index.js";
import { buildings, floors, reservations, rooms } from "../../db/schema.js";
import type { RoomType } from "../../db/schema.js";

export interface RoomWithReservations {
  id: string;
  signature: string;
  name: string;
  roomType: RoomType;
  svgId: string;
  isPlaceholder: boolean;
  reservations: { id: string; startTime: string; endTime: string; title: string }[];
}

/** Wszystkie sale, które można rezerwować (bez placeholderów), po sygnaturze. */
export function listBookableRooms(
  database: AppDatabase,
): { id: string; signature: string; name: string }[] {
  return database
    .select({ id: rooms.id, signature: rooms.signature, name: rooms.name })
    .from(rooms)
    .where(eq(rooms.isPlaceholder, false))
    .orderBy(asc(rooms.signature))
    .all();
}

/**
 * Sale piętra wraz z aktywnymi i przyszłymi rezerwacjami (end > now,
 * start < horizon), posortowanymi po starcie.
 */
export function listRoomsForFloor(
  database: AppDatabase,
  buildingCode: string,
  level: number,
  nowIso: string,
  horizonIso: string,
): RoomWithReservations[] {
  const roomRows = database
    .select({
      id: rooms.id,
      signature: rooms.signature,
      name: rooms.name,
      roomType: rooms.roomType,
      svgId: rooms.svgId,
      isPlaceholder: rooms.isPlaceholder,
    })
    .from(rooms)
    .innerJoin(floors, eq(rooms.floorId, floors.id))
    .innerJoin(buildings, eq(floors.buildingId, buildings.id))
    .where(and(eq(buildings.code, buildingCode), eq(floors.level, level)))
    .orderBy(asc(rooms.svgId))
    .all();

  if (roomRows.length === 0) return [];

  const reservationRows = database
    .select({
      id: reservations.id,
      roomId: reservations.roomId,
      startTime: reservations.startTime,
      endTime: reservations.endTime,
      title: reservations.title,
    })
    .from(reservations)
    .where(
      and(
        inArray(
          reservations.roomId,
          roomRows.map((r) => r.id),
        ),
        gt(reservations.endTime, nowIso),
        lt(reservations.startTime, horizonIso),
      ),
    )
    .orderBy(asc(reservations.startTime))
    .all();

  return roomRows.map((room) => ({
    ...room,
    reservations: reservationRows
      .filter((r) => r.roomId === room.id)
      .map(({ roomId: _roomId, ...rest }) => rest),
  }));
}
