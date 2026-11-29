import "dotenv/config";
import { eq } from "drizzle-orm";
import { db } from "../index.js";
import { APP_ROLES, reservations, roles, users } from "../schema.js";

// Czyści dane tworzone w trakcie używania aplikacji (rezerwacje i konta
// zwykłych użytkowników). Zostają dane z seedów: role, kampus (budynki,
// piętra, sale) oraz konta ADMIN.
const [adminRole] = await db
  .select({ id: roles.id })
  .from(roles)
  .where(eq(roles.name, APP_ROLES.USER))
  .limit(1);

const deletedReservations = await db
  .delete(reservations)
  .returning({ id: reservations.id });

const deletedUsers = adminRole
  ? await db
      .delete(users)
      .where(eq(users.roleId, adminRole.id))
      .returning({ id: users.id })
  : [];

console.log(
  `Usunięto rezerwacje: ${deletedReservations.length}, użytkowników (USER): ${deletedUsers.length}. Role, kampus i konta ADMIN zostały.`,
);
