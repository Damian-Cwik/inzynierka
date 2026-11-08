import "dotenv/config";
import { db } from "../index.js";
import { APP_ROLES, roles } from "../schema.js";

const roleRows = Object.values(APP_ROLES).map((name) => ({ name }));

await db.insert(roles).values(roleRows).onConflictDoNothing({
  target: roles.name,
});

console.log(`Zapisano role: ${roleRows.map((role) => role.name).join(", ")}`);
