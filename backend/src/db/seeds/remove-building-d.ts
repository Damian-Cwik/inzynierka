import "dotenv/config";
import { eq } from "drizzle-orm";
import { db } from "../index.js";
import { buildings } from "../schema.js";

const deleted = await db
  .delete(buildings)
  .where(eq(buildings.code, "D"))
  .returning({ id: buildings.id });

console.log(`Usunięto budynek D (wraz z piętrami, salami i rezerwacjami): ${deleted.length}`);
