import * as z from "zod";
import { userRoleSchema } from "./auth";

export const adminReservationSchema = z.object({
  id: z.string(),
  userId: z.string(),
  userName: z.string(),
  userEmail: z.string(),
  roomId: z.string(),
  roomSignature: z.string(),
  roomName: z.string(),
  date: z.string(),
  start: z.string(),
  end: z.string(),
  title: z.string(),
});

export const adminReservationListResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    reservations: z.array(adminReservationSchema),
    total: z.number().int(),
    limit: z.number().int(),
    offset: z.number().int(),
  }),
});

export const adminRoomSchema = z.object({
  id: z.string(),
  signature: z.string(),
  name: z.string(),
});

export const adminRoomsResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ rooms: z.array(adminRoomSchema) }),
});

export const ROOM_TYPE_VALUES = ["LECTURE", "LAB", "EXERCISE"] as const;
export const roomTypeSchema = z.enum(ROOM_TYPE_VALUES);

export const managedRoomSchema = z.object({
  id: z.string(),
  signature: z.string(),
  name: z.string(),
  roomType: roomTypeSchema,
  isActive: z.boolean(),
  svgId: z.string(),
  buildingCode: z.string(),
  floor: z.number().int(),
  futureReservations: z.number().int(),
});

export const managedRoomsResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ rooms: z.array(managedRoomSchema) }),
});

export const managedRoomResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ room: managedRoomSchema }),
});

export const adminStatsResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    usersTotal: z.number().int(),
    adminsTotal: z.number().int(),
    reservationsTotal: z.number().int(),
    upcomingReservations: z.number().int(),
    reservationsByDay: z.array(
      z.object({ date: z.string(), count: z.number().int() }),
    ),
    today: z.object({
      date: z.string(),
      reservationsCount: z.number().int(),
      roomsOccupiedNow: z.number().int(),
      upcoming: z.array(adminReservationSchema),
    }),
    recentUsers: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
        email: z.string(),
        role: userRoleSchema,
        createdAt: z.string(),
      }),
    ),
    recentReservations: z.array(adminReservationSchema),
  }),
});

export interface AdminReservationsParams {
  userId?: string;
  roomId?: string;
  from?: string;
  to?: string;
  q?: string;
  limit?: number;
  offset?: number;
}

export type AdminReservation = z.infer<typeof adminReservationSchema>;
export type AdminReservationList = z.infer<
  typeof adminReservationListResponseSchema
>["data"];
export type AdminRoom = z.infer<typeof adminRoomSchema>;
export type RoomTypeValue = z.infer<typeof roomTypeSchema>;
export type ManagedRoom = z.infer<typeof managedRoomSchema>;
export interface UpdateRoomInput {
  name?: string;
  roomType?: RoomTypeValue;
  isActive?: boolean;
}
export type AdminStats = z.infer<typeof adminStatsResponseSchema>["data"];
