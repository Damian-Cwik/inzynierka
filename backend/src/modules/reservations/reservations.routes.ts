import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import * as z from "zod";
import { db } from "../../db/index.js";
import { utcToWall } from "../../lib/campusTime.js";
import { serverError } from "../../lib/responses.js";
import { requireRole } from "../../middleware/require-role.js";
import { requireAuth } from "../auth/auth.middleware.js";
import type { AuthEnv } from "../auth/auth.middleware.js";
import { broadcastRoomsInvalidate } from "../realtime/ws.hub.js";
import {
  createReservations,
  deleteReservation,
  listMyReservations,
  updateReservation,
} from "./reservations.service.js";
import {
  END_OF_DAY_LABEL,
  MAX_RANGE_DAYS,
  listDatesInRange,
  resolveReservationTime,
} from "./reservations.time.js";

const createSchema = z.object({
  roomId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  /** Data końcowa zakresu (włącznie). Brak = jeden dzień. */
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  start: z.string().regex(/^\d{2}:\d{2}$/),
  end: z.string().regex(/^\d{2}:\d{2}$/),
  title: z.string().trim().min(1).max(100),
});

const reservations = new Hono<AuthEnv>();

reservations.use("*", requireAuth);

// Student może tylko przeglądać (GET /mine); zapis wymaga wykładowcy lub admina.
const canReserve = requireRole("LECTURER", "ADMIN");

reservations.post("/", canReserve, zValidator("json", createSchema), (c) => {
  const input = c.req.valid("json");
  const { sub: userId, role } = c.get("jwtPayload");

  const endDate = input.endDate ?? input.date;
  const dates = listDatesInRange(input.date, endDate);
  if (!dates) {
    return c.json(
      { success: false, error: "Niepoprawny zakres dat" },
      422,
    );
  }
  if (dates.length > MAX_RANGE_DAYS) {
    return c.json(
      {
        success: false,
        error: `Zakres może obejmować maksymalnie ${MAX_RANGE_DAYS} dni`,
      },
      422,
    );
  }

  const slots: { date: string; startTime: string; endTime: string }[] = [];
  for (const date of dates) {
    const time = resolveReservationTime(
      { date, start: input.start, end: input.end },
      new Date(),
      role,
    );
    if (!time.ok) {
      return c.json({ success: false, error: time.reason }, 422);
    }
    slots.push({
      date,
      startTime: time.startTime,
      endTime: time.endTime,
    });
  }

  try {
    const result = createReservations(db, {
      userId,
      roomId: input.roomId,
      slots: slots.map(({ startTime, endTime }) => ({ startTime, endTime })),
      title: input.title,
    });

    if (result === "ROOM_NOT_FOUND") {
      return c.json({ success: false, error: "Nie znaleziono sali" }, 404);
    }
    if (result === "ROOM_NOT_BOOKABLE") {
      return c.json(
        { success: false, error: "Tej sali nie można jeszcze rezerwować" },
        403,
      );
    }
    if (result === "SLOT_TAKEN") {
      return c.json(
        {
          success: false,
          error:
            dates.length > 1
              ? "Co najmniej jeden termin w wybranym zakresie jest już zajęty"
              : "Ten termin jest już zajęty",
        },
        409,
      );
    }

    // Transakcja zakończona (COMMIT) - dopiero teraz powiadamiamy klientów.
    broadcastRoomsInvalidate();

    return c.json(
      {
        success: true,
        data: {
          bookings: result.map((row, index) => ({
            id: row.id,
            date: slots[index]?.date ?? input.date,
            start: input.start,
            end: input.end,
            title: row.title,
          })),
        },
      },
      201,
    );
  } catch (error) {
    return serverError(c, error);
  }
});

const seriesSchema = z.object({
  roomId: z.string().min(1),
  title: z.string().trim().min(1).max(100),
  slots: z
    .array(
      z.object({
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        start: z.string().regex(/^\d{2}:\d{2}$/),
        end: z.string().regex(/^\d{2}:\d{2}$/),
      }),
    )
    .min(1)
    .max(MAX_RANGE_DAYS),
});

/** Seria terminów w jednej sali (każdy dzień może mieć inne godziny), atomowo. */
reservations.post("/series", canReserve, zValidator("json", seriesSchema), (c) => {
  const input = c.req.valid("json");
  const { sub: userId, role } = c.get("jwtPayload");

  const resolved: { startTime: string; endTime: string }[] = [];
  for (const slot of input.slots) {
    const time = resolveReservationTime(slot, new Date(), role);
    if (!time.ok) {
      return c.json(
        { success: false, error: `${slot.date}: ${time.reason}` },
        422,
      );
    }
    resolved.push({ startTime: time.startTime, endTime: time.endTime });
  }

  // Terminy serii nie mogą nakładać się na siebie.
  for (let i = 0; i < resolved.length; i++) {
    for (let j = i + 1; j < resolved.length; j++) {
      const a = resolved[i];
      const b = resolved[j];
      if (a && b && a.startTime < b.endTime && a.endTime > b.startTime) {
        return c.json(
          { success: false, error: "Terminy w serii nakładają się na siebie" },
          422,
        );
      }
    }
  }

  try {
    const result = createReservations(db, {
      userId,
      roomId: input.roomId,
      slots: resolved,
      title: input.title,
    });

    if (result === "ROOM_NOT_FOUND") {
      return c.json({ success: false, error: "Nie znaleziono sali" }, 404);
    }
    if (result === "ROOM_NOT_BOOKABLE") {
      return c.json(
        { success: false, error: "Tej sali nie można jeszcze rezerwować" },
        403,
      );
    }
    if (result === "SLOT_TAKEN") {
      return c.json(
        {
          success: false,
          error: "Co najmniej jeden termin w serii jest już zajęty",
        },
        409,
      );
    }

    broadcastRoomsInvalidate();
    return c.json(
      {
        success: true,
        data: {
          bookings: result.map((row, index) => ({
            id: row.id,
            date: input.slots[index]?.date ?? "",
            start: input.slots[index]?.start ?? "",
            end: input.slots[index]?.end ?? "",
            title: row.title,
          })),
        },
      },
      201,
    );
  } catch (error) {
    return serverError(c, error);
  }
});

reservations.get("/mine", (c) => {
  const { sub: userId } = c.get("jwtPayload");

  try {
    const rows = listMyReservations(db, userId, new Date().toISOString());
    const data = rows.map((row) => {
      const start = utcToWall(row.startTime);
      const end = utcToWall(row.endTime);
      // Koniec o północy zapisany jako 00:00 dnia następnego -> pokazujemy 23:59.
      const endTime = end.date === start.date ? end.time : END_OF_DAY_LABEL;
      return {
        id: row.id,
        roomId: row.roomId,
        roomSignature: row.roomSignature,
        roomName: row.roomName,
        date: start.date,
        start: start.time,
        end: endTime,
        title: row.title,
      };
    });
    return c.json({ success: true, data: { reservations: data } });
  } catch (error) {
    return serverError(c, error);
  }
});

const updateSchema = z.object({
  roomId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  start: z.string().regex(/^\d{2}:\d{2}$/),
  end: z.string().regex(/^\d{2}:\d{2}$/),
  title: z.string().trim().min(1).max(100).optional(),
});

reservations.patch("/:id", canReserve, zValidator("json", updateSchema), (c) => {
  const input = c.req.valid("json");
  const { sub: userId, role } = c.get("jwtPayload");

  const time = resolveReservationTime(
    { date: input.date, start: input.start, end: input.end },
    new Date(),
    role,
  );
  if (!time.ok) {
    return c.json({ success: false, error: time.reason }, 422);
  }

  try {
    const result = updateReservation(
      db,
      c.req.param("id"),
      {
        roomId: input.roomId,
        startTime: time.startTime,
        endTime: time.endTime,
        title: input.title,
      },
      { userId, role },
    );

    if (result === "NOT_FOUND") {
      return c.json({ success: false, error: "Nie znaleziono rezerwacji" }, 404);
    }
    if (result === "FORBIDDEN") {
      return c.json({ success: false, error: "Brak uprawnień" }, 403);
    }
    if (result === "ROOM_NOT_FOUND") {
      return c.json({ success: false, error: "Nie znaleziono sali" }, 404);
    }
    if (result === "ROOM_NOT_BOOKABLE") {
      return c.json(
        { success: false, error: "Tej sali nie można jeszcze rezerwować" },
        403,
      );
    }
    if (result === "SLOT_TAKEN") {
      return c.json(
        { success: false, error: "Ten termin jest już zajęty" },
        409,
      );
    }

    broadcastRoomsInvalidate();
    return c.json({
      success: true,
      data: {
        booking: {
          id: result.id,
          roomId: result.roomId,
          date: input.date,
          start: input.start,
          end: input.end,
          title: result.title,
        },
      },
    });
  } catch (error) {
    return serverError(c, error);
  }
});

reservations.delete("/:id", canReserve, (c) => {
  const { sub: userId, role } = c.get("jwtPayload");

  try {
    const result = deleteReservation(db, c.req.param("id"), { userId, role });

    if (result === "NOT_FOUND") {
      return c.json({ success: false, error: "Nie znaleziono rezerwacji" }, 404);
    }
    if (result === "FORBIDDEN") {
      return c.json({ success: false, error: "Brak uprawnień" }, 403);
    }

    broadcastRoomsInvalidate();
    return c.json({ success: true, data: null });
  } catch (error) {
    return serverError(c, error);
  }
});

export { reservations };
