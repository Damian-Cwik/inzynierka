import * as z from "zod";
import { APP_ROLES, users } from "../../db/schema.js";

export const appRoleSchema = z.enum(APP_ROLES);
export const nameSchema = z.string().trim().min(2).max(50);
export const emailSchema = z.email().toLowerCase();
export const passwordSchema = z.string().min(8).max(32);

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = registerSchema.pick({ email: true, password: true });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
