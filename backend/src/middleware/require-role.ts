import { createMiddleware } from "hono/factory";
import type { AppRole } from "../db/schema.js";
import type { AuthEnv } from "../modules/auth/auth.middleware.js";

export const requireRole = (...allowedRoles: AppRole[]) =>
  createMiddleware<AuthEnv>(async (c, next) => {
    if (!allowedRoles.includes(c.get("jwtPayload").role)) {
      return c.json({ success: false, error: "Brak uprawnień" }, 403);
    }
    await next();
  });
