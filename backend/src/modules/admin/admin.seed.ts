import { hash } from "@node-rs/argon2";
import { eq } from "drizzle-orm";
import type { AppDatabase } from "../../db/index.js";
import { APP_ROLES, roles, users } from "../../db/schema.js";

const ARGON2ID = 2;

export interface EnsureAdminInput {
  name: string;
  email: string;
  password: string;
  resetPassword?: boolean;
}

export type EnsureAdminResult = "CREATED" | "EXISTS" | "UPDATED";

/**
 * Idempotentnie tworzy konto ADMIN. Istniejące konto z tym e-mailem zostaje
 * nietknięte, chyba że `resetPassword` - wtedy ustawia hasło i rolę ADMIN.
 */
export async function ensureAdmin(
  database: AppDatabase,
  input: EnsureAdminInput,
): Promise<EnsureAdminResult> {
  const [adminRole] = await database
    .select({ id: roles.id })
    .from(roles)
    .where(eq(roles.name, APP_ROLES.ADMIN))
    .limit(1);
  if (!adminRole) {
    throw new Error("Brak roli ADMIN w bazie (uruchom db:seed-roles)");
  }

  const [existing] = await database
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  const password = await hash(input.password, { algorithm: ARGON2ID });

  if (existing) {
    if (!input.resetPassword) return "EXISTS";
    await database
      .update(users)
      .set({ password, roleId: adminRole.id })
      .where(eq(users.id, existing.id));
    return "UPDATED";
  }

  await database.insert(users).values({
    name: input.name,
    email: input.email,
    password,
    roleId: adminRole.id,
  });
  return "CREATED";
}
