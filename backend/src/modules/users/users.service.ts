import { hash, verify } from "@node-rs/argon2";
import { and, asc, count, eq, like, ne, or, sql } from "drizzle-orm";
import { v7 as uuidv7 } from "uuid";
import { db } from "../../db/index.js";
import { tryCatch } from "../../lib/tryCatch.js";
import { APP_ROLES, roles, users } from "../../db/schema.js";
import type { AppRole } from "../../db/schema.js";
import type {
  UserAdminUpdateInput,
  UserCreateInput,
  UserDto,
  UserListItem,
  UserListQuery,
} from "./users.schema.js";

const ARGON2ID = 2;

const userColumns = {
  id: users.id,
  name: users.name,
  email: users.email,
  createdAt: users.createdAt,
  role: roles.name,
};

async function findRoleId(name: AppRole): Promise<string> {
  const [role] = await db
    .select({ id: roles.id })
    .from(roles)
    .where(eq(roles.name, name))
    .limit(1);

  if (!role)
    throw new Error(`Brak roli ${name} w bazie (uruchom db:seed-roles)`);
  return role.id;
}

export async function getUserById(id: string): Promise<UserDto | null> {
  const [user] = await db
    .select(userColumns)
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(eq(users.id, id))
    .limit(1);

  return user ?? null;
}

export async function listUsers({ role, q, limit, offset }: UserListQuery) {
  const pattern = q ? `%${q.replace(/[\\%_]/g, "\\$&")}%` : undefined;
  const filter = and(
    role ? eq(roles.name, role) : undefined,
    pattern
      ? or(
          sql`${users.name} like ${pattern} escape '\\'`,
          sql`${users.email} like ${pattern} escape '\\'`,
        )
      : undefined,
  );

  const rows: UserListItem[] = await db
    .select({
      ...userColumns,
      reservationsCount: sql<number>`(select count(*) from reservations where reservations.user_id = ${users.id})`.mapWith(
        Number,
      ),
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(filter)
    .orderBy(asc(users.createdAt), asc(users.id))
    .limit(limit)
    .offset(offset);

  const [totalRow] = await db
    .select({ total: count() })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(filter);

  return { users: rows, total: totalRow?.total ?? 0, limit, offset };
}

/** Czy użytkownik jest jedynym adminem w systemie. */
async function isLastAdmin(id: string): Promise<boolean> {
  const admins = await db
    .select({ id: users.id })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(eq(roles.name, APP_ROLES.ADMIN));
  return admins.length === 1 && admins[0]?.id === id;
}

// null = e-mail zajęty
export async function createUser(
  input: UserCreateInput,
): Promise<UserDto | null> {
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);
  if (existing) return null;

  const id = uuidv7();
  await db.insert(users).values({
    id,
    name: input.name,
    email: input.email,
    password: await hash(input.password, { algorithm: ARGON2ID }),
    roleId: await findRoleId(input.role),
  });

  const user = await getUserById(id);
  if (!user) throw new Error("Nie udało się odczytać utworzonego użytkownika");
  return user;
}

export async function updateUser(
  id: string,
  input: UserAdminUpdateInput,
): Promise<UserDto | "NOT_FOUND" | "EMAIL_TAKEN" | "LAST_ADMIN"> {
  if (
    input.role !== undefined &&
    input.role !== APP_ROLES.ADMIN &&
    (await isLastAdmin(id))
  ) {
    return "LAST_ADMIN";
  }

  if (input.email) {
    const [taken] = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.email, input.email), ne(users.id, id)))
      .limit(1);
    if (taken) return "EMAIL_TAKEN";
  }

  // drizzle pomija pola undefined, więc nie trzeba budować obiektu ręcznie
  await db
    .update(users)
    .set({
      name: input.name,
      email: input.email,
      password: input.password
        ? await hash(input.password, { algorithm: ARGON2ID })
        : undefined,
      roleId: input.role ? await findRoleId(input.role) : undefined,
    })
    .where(eq(users.id, id));

  return (await getUserById(id)) ?? "NOT_FOUND";
}

export async function changeOwnPassword(
  id: string,
  currentPassword: string,
  newPassword: string,
): Promise<"OK" | "NOT_FOUND" | "WRONG_PASSWORD"> {
  const [row] = await db
    .select({ password: users.password })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);
  if (!row) return "NOT_FOUND";

  const { data: isValid } = await tryCatch(
    verify(row.password, currentPassword),
  );
  if (!isValid) return "WRONG_PASSWORD";

  await db
    .update(users)
    .set({ password: await hash(newPassword, { algorithm: ARGON2ID }) })
    .where(eq(users.id, id));

  return "OK";
}

export async function deleteUser(
  id: string,
): Promise<boolean | "LAST_ADMIN"> {
  if (await isLastAdmin(id)) return "LAST_ADMIN";

  const deleted = await db
    .delete(users)
    .where(eq(users.id, id))
    .returning({ id: users.id });

  return deleted.length > 0;
}
