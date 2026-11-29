import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import * as z from "zod";
import { db } from "../../db/index.js";
import { serverError } from "../../lib/responses.js";
import { requireAuth } from "../auth/auth.middleware.js";
import type { AuthEnv } from "../auth/auth.middleware.js";
import { BOOKING_HORIZON_DAYS } from "../reservations/reservations.time.js";
import { listBookableRooms, listRoomsForFloor } from "./rooms.service.js";

const roomsQuerySchema = z.object({
  building: z.enum(["C", "D"]),
  floor: z.coerce.number().int().min(0).max(10),
});

const DAY_MS = 24 * 60 * 60 * 1000;

const rooms = new Hono<AuthEnv>();

rooms.use("*", requireAuth);

/** Lista wszystkich rezerwowalnych sal (np. do zmiany sali w edycji rezerwacji). */
rooms.get("/all", (c) => {
  try {
    return c.json({ success: true, data: { rooms: listBookableRooms(db) } });
  } catch (error) {
    return serverError(c, error);
  }
});

rooms.get("/", zValidator("query", roomsQuerySchema), (c) => {
  const { building, floor } = c.req.valid("query");
  const now = new Date();
  const horizon = new Date(now.getTime() + BOOKING_HORIZON_DAYS * DAY_MS);

  try {
    const data = listRoomsForFloor(
      db,
      building,
      floor,
      now.toISOString(),
      horizon.toISOString(),
    );
    return c.json({ success: true, data: { rooms: data } });
  } catch (error) {
    return serverError(c, error);
  }
});

export { rooms };
