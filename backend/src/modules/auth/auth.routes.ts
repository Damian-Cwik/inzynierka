import { Hono } from "hono";
import type { Context } from "hono";
import { zValidator } from "@hono/zod-validator";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { env } from "../../lib/env.js";
import { serverError } from "../../lib/responses.js";
import { tryCatch } from "../../lib/tryCatch.js";
import { loginSchema, registerSchema } from "./auth.schema.js";
import {
  REFRESH_TOKEN_TTL_SECONDS,
  logInUser,
  refreshSession,
  registerNewUser,
} from "./auth.service.js";

const REFRESH_COOKIE = "refresh_token";

const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "Lax",
  path: "/",
} as const;

const setRefreshCookie = (c: Context, token: string) =>
  setCookie(c, REFRESH_COOKIE, token, {
    ...cookieOptions,
    maxAge: REFRESH_TOKEN_TTL_SECONDS,
  });

const auth = new Hono();

auth.post("/register", zValidator("json", registerSchema), async (c) => {
  const { data: session, error } = await tryCatch(
    registerNewUser(c.req.valid("json")),
  );

  if (error) return serverError(c, error);
  if (!session) {
    return c.json(
      {
        success: false,
        error: "Użytkownik z takim adresem e-mail już istnieje",
      },
      409,
    );
  }

  setRefreshCookie(c, session.refreshToken);
  return c.json(
    {
      success: true,
      data: { accessToken: session.accessToken, user: session.user },
    },
    201,
  );
});

auth.post("/login", zValidator("json", loginSchema), async (c) => {
  const { data: session, error } = await tryCatch(
    logInUser(c.req.valid("json")),
  );

  if (error) return serverError(c, error);
  if (!session) {
    return c.json(
      { success: false, error: "Nieprawidłowy e-mail lub hasło" },
      401,
    );
  }

  setRefreshCookie(c, session.refreshToken);
  return c.json({
    success: true,
    data: { accessToken: session.accessToken, user: session.user },
  });
});

auth.post("/refresh", async (c) => {
  const token = getCookie(c, REFRESH_COOKIE);
  if (!token) {
    return c.json({ success: false, error: "Brak tokenu odświeżania" }, 401);
  }

  const { data: session, error } = await tryCatch(refreshSession(token));

  if (error) return serverError(c, error);
  if (!session) {
    return c.json(
      { success: false, error: "Sesja wygasła, zaloguj się ponownie" },
      401,
    );
  }

  return c.json({
    success: true,
    data: { accessToken: session.accessToken, user: session.user },
  });
});

auth.post("/logout", (c) => {
  deleteCookie(c, REFRESH_COOKIE, cookieOptions);
  return c.json({ success: true, data: null });
});

export { auth };
