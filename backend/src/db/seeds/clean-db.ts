import "dotenv/config";
import { eq, ne } from "drizzle-orm";
import { db } from "../index.js";
import { APP_ROLES, reservations, roles, users } from "../schema.js";

// Czyści dane tworzone w trakcie używania aplikacji (rezerwacje i konta
// studentów oraz wykładowców). Zostają dane z seedów: role, kampus (budynki,
// piętra, sale) oraz konta ADMIN.
const [adminRole] = await db
  .select({ id: roles.id })
  .from(roles)
  .where(eq(roles.name, APP_ROLES.ADMIN))
  .limit(1);

const deletedReservations = await db
  .delete(reservations)
  .returning({ id: reservations.id });

const deletedUsers = adminRole
  ? await db
      .delete(users)
      .where(ne(users.roleId, adminRole.id))
      .returning({ id: users.id })
  : [];

console.log(
  `Usunięto rezerwacje: ${deletedReservations.length}, użytkowników (STUDENT/LECTURER): ${deletedUsers.length}. Role, kampus i konta ADMIN zostały.`,
);
