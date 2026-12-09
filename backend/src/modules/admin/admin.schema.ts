import * as z from "zod";
import { ROOM_TYPE_NAMES } from "../../db/schema.js";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const adminReservationsQuerySchema = z.object({
  userId: z.string().min(1).optional(),
  roomId: z.string().min(1).optional(),
  /** Pierwszy dzień (włącznie), czas kampusu. */
  from: isoDate.optional(),
  /** Ostatni dzień (włącznie), czas kampusu. */
  to: isoDate.optional(),
  q: z.string().trim().min(1).max(100).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).default(0),
});

export type AdminReservationsQuery = z.infer<
  typeof adminReservationsQuerySchema
>;

export const updateRoomSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    roomType: z.enum(ROOM_TYPE_NAMES).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "Podaj co najmniej jedno pole do zmiany",
  });

export type UpdateRoomInput = z.infer<typeof updateRoomSchema>;
