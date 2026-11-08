import { jwt } from "hono/jwt";
import type { AppRole } from "../../db/schema.js";
import { env } from "../../lib/env.js";

export type AccessTokenPayload = { sub: string; role: AppRole };

export type AuthEnv = { Variables: { jwtPayload: AccessTokenPayload } };

export const requireAuth = jwt({ secret: env.JWT_ACCESS_SECRET, alg: "HS256" });
