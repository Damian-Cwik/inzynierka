import { verify } from "@node-rs/argon2";
import { eq } from "drizzle-orm";
import { sign, verify as verifyJwt } from "hono/jwt";
import { db } from "../../db/index.js";
import { APP_ROLES, roles, users } from "../../db/schema.js";
import { env } from "../../lib/env.js";
import { tryCatch } from "../../lib/tryCatch.js";
import { createUser, getUserById } from "../users/users.service.js";
import type { UserDto } from "../users/users.schema.js";
import type { LoginInput, RegisterInput } from "./auth.schema.js";

const ACCESS_TOKEN_TTL_SECONDS = 60 * 15;
export const REFRESH_TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7;

function signToken(
  payload: Record<string, string>,
  secret: string,
  ttl: number,
) {
  const now = Math.floor(Date.now() / 1000);
  return sign({ ...payload, iat: now, exp: now + ttl }, secret, "HS256");
}

async function createSession(user: UserDto) {
  const [accessToken, refreshToken] = await Promise.all([
    signToken(
      { sub: user.id, role: user.role },
      env.JWT_ACCESS_SECRET,
      ACCESS_TOKEN_TTL_SECONDS,
    ),
    signToken(
      { sub: user.id },
      env.JWT_REFRESH_SECRET,
      REFRESH_TOKEN_TTL_SECONDS,
    ),
  ]);

  return { user, accessToken, refreshToken };
}

export async function registerNewUser(input: RegisterInput) {
  const user = await createUser({ ...input, role: APP_ROLES.STUDENT });
  return user ? createSession(user) : null;
}

export async function logInUser({ email, password }: LoginInput) {
  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      createdAt: users.createdAt,
      role: roles.name,
      password: users.password,
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(eq(users.email, email))
    .limit(1);

  if (!row) return null;

  const { data: isValid } = await tryCatch(verify(row.password, password));
  if (!isValid) return null;

  const { password: _hash, ...user } = row;
  return createSession(user);
}

export async function refreshSession(refreshToken: string) {
  const { data: payload, error } = await tryCatch(
    verifyJwt(refreshToken, env.JWT_REFRESH_SECRET, "HS256"),
  );

  const userId = payload?.sub;
  if (error || typeof userId !== "string") return null;

  const user = await getUserById(userId);
  return user ? createSession(user) : null;
}
