import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { db } from "../../db/index.js";
import { GEMINI_KEY_PLACEHOLDER, env } from "../../lib/env.js";
import { createRateLimiter } from "../../lib/rateLimit.js";
import { serverError } from "../../lib/responses.js";
import { requireAuth } from "../auth/auth.middleware.js";
import type { AuthEnv } from "../auth/auth.middleware.js";
import { GeminiError } from "./assistant.gemini.js";
import { assistantQuerySchema } from "./assistant.schema.js";
import { runAssistantQuery } from "./assistant.service.js";

// 10 zapytań na minutę na użytkownika - chroni limit klucza Google AI Studio.
const limiter = createRateLimiter(10, 60_000);

const assistant = new Hono<AuthEnv>();

assistant.use("*", requireAuth);

assistant.post("/query", zValidator("json", assistantQuerySchema), async (c) => {
  const input = c.req.valid("json");
  const { sub: userId, role } = c.get("jwtPayload");

  if (env.GEMINI_API_KEY === GEMINI_KEY_PLACEHOLDER) {
    return c.json(
      { success: false, error: "Asystent nie jest skonfigurowany" },
      503,
    );
  }
  if (!limiter.take(userId)) {
    return c.json(
      {
        success: false,
        error: "Zbyt wiele zapytań do asystenta, spróbuj za chwilę",
      },
      429,
    );
  }

  try {
    const result = await runAssistantQuery(
      db,
      { apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL },
      { userId, role },
      input,
    );
    return c.json({ success: true, data: result });
  } catch (error) {
    if (error instanceof GeminiError) {
      return c.json(
        { success: false, error: "Asystent jest chwilowo niedostępny" },
        502,
      );
    }
    return serverError(c, error);
  }
});

export { assistant };
