import "dotenv/config";
import { db } from "../index.js";
import { APP_ROLES } from "../schema.js";
import { ensureRoles } from "./ensure-roles.js";

const { renamedLegacyUser } = await ensureRoles(db);

if (renamedLegacyUser) console.log("Przemianowano rolę USER na STUDENT");
console.log(`Zapisano role: ${Object.values(APP_ROLES).join(", ")}`);
