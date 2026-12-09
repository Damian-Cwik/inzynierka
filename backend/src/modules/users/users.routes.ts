import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { createRateLimiter } from "../../lib/rateLimit.js";
import { serverError } from "../../lib/responses.js";
import { tryCatch } from "../../lib/tryCatch.js";
import { requireRole } from "../../middleware/require-role.js";
import { requireAuth } from "../auth/auth.middleware.js";
import type { AuthEnv } from "../auth/auth.middleware.js";
import {
  userAdminUpdateSchema,
  userCreateSchema,
  userListQuerySchema,
  userPasswordChangeSchema,
  userSelfUpdateSchema,
} from "./users.schema.js";
import {
  changeOwnPassword,
  createUser,
  deleteUser,
  getUserById,
  listUsers,
  updateUser,
} from "./users.service.js";

const NOT_FOUND = {
  success: false,
  error: "Nie znaleziono użytkownika",
} as const;
const LAST_ADMIN = {
  success: false,
  error: "Nie można usunąć ani zdegradować ostatniego administratora",
} as const;
const EMAIL_TAKEN = {
  success: false,
  error: "Użytkownik z takim adresem e-mail już istnieje",
} as const;

const WRONG_PASSWORD = {
  success: false,
  error: "Obecne hasło jest niepoprawne",
} as const;

const adminOnly = requireRole("ADMIN");
const passwordLimiter = createRateLimiter(5, 15 * 60_000);

const users = new Hono<AuthEnv>();

users.use("*", requireAuth);

users.get("/me", async (c) => {
  const { data: user, error } = await tryCatch(
    getUserById(c.get("jwtPayload").sub),
  );

  if (error) return serverError(c, error);
  if (!user) return c.json(NOT_FOUND, 404);

  return c.json({ success: true, data: { user } });
});

users.patch("/me", zValidator("json", userSelfUpdateSchema), async (c) => {
  const { data: result, error } = await tryCatch(
    updateUser(c.get("jwtPayload").sub, c.req.valid("json")),
  );

  if (error) return serverError(c, error);
  if (result === "NOT_FOUND") return c.json(NOT_FOUND, 404);
  if (result === "EMAIL_TAKEN") return c.json(EMAIL_TAKEN, 409);
  if (result === "LAST_ADMIN") return c.json(LAST_ADMIN, 409);

  return c.json({ success: true, data: { user: result } });
});

users.patch(
  "/me/password",
  zValidator("json", userPasswordChangeSchema),
  async (c) => {
    const userId = c.get("jwtPayload").sub;
    if (!passwordLimiter.take(userId)) {
      return c.json(
        {
          success: false,
          error: "Zbyt wiele prób zmiany hasła, spróbuj za kilka minut",
        },
        429,
      );
    }

    const { currentPassword, newPassword } = c.req.valid("json");
    const { data: result, error } = await tryCatch(
      changeOwnPassword(userId, currentPassword, newPassword),
    );

    if (error) return serverError(c, error);
    if (result === "NOT_FOUND") return c.json(NOT_FOUND, 404);
    if (result === "WRONG_PASSWORD") return c.json(WRONG_PASSWORD, 400);

    return c.json({ success: true, data: null });
  },
);

users.get(
  "/",
  adminOnly,
  zValidator("query", userListQuerySchema),
  async (c) => {
    const { data, error } = await tryCatch(listUsers(c.req.valid("query")));

    if (error) return serverError(c, error);

    return c.json({ success: true, data });
  },
);

users.post("/", adminOnly, zValidator("json", userCreateSchema), async (c) => {
  const { data: user, error } = await tryCatch(createUser(c.req.valid("json")));

  if (error) return serverError(c, error);
  if (!user) return c.json(EMAIL_TAKEN, 409);

  return c.json({ success: true, data: { user } }, 201);
});

users.get("/:id", adminOnly, async (c) => {
  const { data: user, error } = await tryCatch(getUserById(c.req.param("id")));

  if (error) return serverError(c, error);
  if (!user) return c.json(NOT_FOUND, 404);

  return c.json({ success: true, data: { user } });
});

users.patch(
  "/:id",
  adminOnly,
  zValidator("json", userAdminUpdateSchema),
  async (c) => {
    const id = c.req.param("id");
    const input = c.req.valid("json");

    if (id === c.get("jwtPayload").sub && input.role) {
      return c.json(
        { success: false, error: "Nie można zmienić własnej roli" },
        400,
      );
    }

    const { data: result, error } = await tryCatch(updateUser(id, input));

    if (error) return serverError(c, error);
    if (result === "NOT_FOUND") return c.json(NOT_FOUND, 404);
    if (result === "EMAIL_TAKEN") return c.json(EMAIL_TAKEN, 409);
    if (result === "LAST_ADMIN") return c.json(LAST_ADMIN, 409);

    return c.json({ success: true, data: { user: result } });
  },
);

users.delete("/:id", adminOnly, async (c) => {
  const id = c.req.param("id");

  if (id === c.get("jwtPayload").sub) {
    return c.json(
      { success: false, error: "Nie można usunąć własnego konta" },
      400,
    );
  }

  const { data: deleted, error } = await tryCatch(deleteUser(id));

  if (error) return serverError(c, error);
  if (deleted === "LAST_ADMIN") return c.json(LAST_ADMIN, 409);
  if (!deleted) return c.json(NOT_FOUND, 404);

  return c.json({ success: true, data: null });
});

export { users };
