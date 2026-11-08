import * as z from "zod";
import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/apiErrors";
import { utcToWall } from "@/lib/campusTime";
import { ROOM_SHAPES } from "@/lib/floorGeometry";
import type { SvgSlotId } from "@/lib/floorGeometry";
import type { BuildingCode, Room } from "@/types/campus";
import type { Booking } from "@/types/dashboard";

const roomTypeLabels: Record<string, string> = {
  LECTURE: "Aula",
  LAB: "Laboratorium",
  EXERCISE: "Sala ćwiczeniowa",
};

// Baza nie przechowuje pojemności ani powierzchni - dane pomocnicze per slot SVG.
const SLOT_DETAILS: Record<SvgSlotId, { capacity: number; area: string }> = {
  "slot-1": { capacity: 60, area: "62.40 m²" },
  "slot-2": { capacity: 30, area: "45.10 m²" },
  "slot-3": { capacity: 25, area: "48.50 m²" },
  "slot-4": { capacity: 20, area: "71.20 m²" },
  "slot-5": { capacity: 15, area: "38.90 m²" },
  "slot-6": { capacity: 28, area: "56.23 m²" },
};

const roomsResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    rooms: z.array(
      z.object({
        id: z.string(),
        signature: z.string(),
        name: z.string(),
        roomType: z.string(),
        svgId: z.string(),
        isPlaceholder: z.boolean(),
        reservations: z.array(
          z.object({
            id: z.string(),
            startTime: z.string(),
            endTime: z.string(),
            title: z.string(),
          }),
        ),
      }),
    ),
  }),
});

const BUILDING_IDS: Record<BuildingCode, string> = {
  C: "building-c",
  D: "building-d",
};

const isSlotId = (value: string): value is SvgSlotId => value in ROOM_SHAPES;

/** Rezerwacje przychodzą jako UTC; w UI zawsze pokazujemy czas kampusu (Warszawa). */
function toBooking(reservation: {
  id: string;
  startTime: string;
  endTime: string;
  title: string;
}): Booking {
  const start = utcToWall(reservation.startTime);
  const end = utcToWall(reservation.endTime);
  return {
    id: reservation.id,
    date: start.date,
    start: start.time,
    // Koniec o północy (00:00 następnego dnia) pokazujemy jako koniec doby 23:59.
    end: end.date === start.date ? end.time : "23:59",
    title: reservation.title,
  };
}

export async function getRooms(
  code: BuildingCode,
  floor: number,
): Promise<Room[]> {
  let payload: unknown;
  try {
    const response = await api.get<unknown>("/rooms", {
      params: { building: code, floor },
    });
    payload = response.data;
  } catch (error: unknown) {
    throw new Error(getApiErrorMessage(error));
  }

  const parsed = roomsResponseSchema.parse(payload);

  return parsed.data.rooms.flatMap((room): Room[] => {
    if (!isSlotId(room.svgId)) return [];
    const details = SLOT_DETAILS[room.svgId];
    return [
      {
        id: room.id,
        buildingId: BUILDING_IDS[code],
        buildingCode: code,
        floor,
        signature: room.signature,
        name: room.name,
        roomType: roomTypeLabels[room.roomType] ?? room.roomType,
        capacity: details.capacity,
        area: details.area,
        svgId: room.svgId,
        shape: ROOM_SHAPES[room.svgId],
        bookings: room.reservations.map(toBooking),
        isPlaceholder: room.isPlaceholder,
      },
    ];
  });
}
