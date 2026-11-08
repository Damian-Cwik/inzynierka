import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { db } from "../../db/index.js";
import { serverError } from "../../lib/responses.js";
import { requireRole } from "../../middleware/require-role.js";
import { requireAuth } from "../auth/auth.middleware.js";
import type { AuthEnv } from "../auth/auth.middleware.js";
import { adminReservationsQuerySchema } from "./admin.schema.js";
import {
  getAdminStats,
  listAdminReservations,
  listAdminRooms,
} from "./admin.service.js";

const admin = new Hono<AuthEnv>();

admin.use("*", requireAuth, requireRole("ADMIN"));

admin.get("/stats", (c) => {
  try {
    const data = getAdminStats(db, new Date());
    return c.json({ success: true, data });
  } catch (error) {
    return serverError(c, error);
  }
});

admin.get("/rooms", (c) => {
  try {
    return c.json({ success: true, data: { rooms: listAdminRooms(db) } });
  } catch (error) {
    return serverError(c, error);
  }
});

admin.get(
  "/reservations",
  zValidator("query", adminReservationsQuerySchema),
  (c) => {
    try {
      const data = listAdminReservations(db, c.req.valid("query"));
      return c.json({ success: true, data });
    } catch (error) {
      return serverError(c, error);
    }
  },
);

admin.get(
  "/users/:id/reservations",
  zValidator("query", adminReservationsQuerySchema),
  (c) => {
    try {
      const data = listAdminReservations(db, {
        ...c.req.valid("query"),
        userId: c.req.param("id"),
      });
      return c.json({ success: true, data });
    } catch (error) {
      return serverError(c, error);
    }
  },
);

export { admin };
