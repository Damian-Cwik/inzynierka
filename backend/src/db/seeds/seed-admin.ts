import "dotenv/config";
import * as z from "zod";
import {
  emailSchema,
  nameSchema,
  passwordSchema,
} from "../../modules/auth/auth.schema.js";
import { ensureAdmin } from "../../modules/admin/admin.seed.js";
import { db } from "../index.js";

const parsed = z
  .object({
    ADMIN_EMAIL: emailSchema,
    ADMIN_PASSWORD: passwordSchema,
    ADMIN_NAME: nameSchema.default("Administrator"),
  })
  .safeParse(process.env);

if (!parsed.success) {
  console.error(
    "Niepoprawna konfiguracja admina (ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME):",
  );
  console.error(z.prettifyError(parsed.error));
  process.exit(1);
}

const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = parsed.data;

const result = await ensureAdmin(db, {
  name: ADMIN_NAME,
  email: ADMIN_EMAIL,
  password: ADMIN_PASSWORD,
  resetPassword: process.argv.includes("--reset-password"),
});

const messages = {
  CREATED: `Utworzono konto admina: ${ADMIN_EMAIL}`,
  EXISTS: `Konto ${ADMIN_EMAIL} już istnieje - bez zmian (użyj --reset-password, by ustawić hasło z env)`,
  UPDATED: `Zaktualizowano konto ${ADMIN_EMAIL}: nowe hasło i rola ADMIN`,
} as const;
console.log(messages[result]);
