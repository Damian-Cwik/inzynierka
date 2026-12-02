import { eq } from "drizzle-orm";
import type { AppDatabase } from "../index.js";
import { APP_ROLES, roles } from "../schema.js";

/**
 * Idempotentnie zapewnia role STUDENT/LECTURER/ADMIN. Migracja ze starego
 * modelu: rola USER staje się STUDENT. Zmieniamy nazwę, a nie id, więc
 * istniejące konta zachowują powiązanie z rolą.
 */
export async function ensureRoles(
  database: AppDatabase,
): Promise<{ renamedLegacyUser: boolean }> {
  const [legacyUser] = await database
    .select({ id: roles.id })
    .from(roles)
    .where(eq(roles.name, "USER" as never))
    .limit(1);
  const [student] = await database
    .select({ id: roles.id })
    .from(roles)
    .where(eq(roles.name, APP_ROLES.STUDENT))
    .limit(1);

  let renamedLegacyUser = false;
  if (legacyUser && !student) {
    await database
      .update(roles)
      .set({ name: APP_ROLES.STUDENT })
      .where(eq(roles.id, legacyUser.id));
    renamedLegacyUser = true;
  }

  await database
    .insert(roles)
    .values(Object.values(APP_ROLES).map((name) => ({ name })))
    .onConflictDoNothing({ target: roles.name });

  return { renamedLegacyUser };
}
