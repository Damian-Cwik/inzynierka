import * as z from "zod";
import type { AppRole } from "../../db/schema.js";
import {
  appRoleSchema,
  emailSchema,
  nameSchema,
  passwordSchema,
} from "../auth/auth.schema.js";

export interface UserDto {
  id: string;
  name: string;
  email: string;
  role: AppRole;
  createdAt: string;
}

export interface UserListItem extends UserDto {
  reservationsCount: number;
}

const hasAnyField = (data: object) => Object.keys(data).length > 0;
const atLeastOne = "Podaj przynajmniej jedno pole do zmiany";

const selfFields = {
  name: nameSchema.optional(),
  email: emailSchema.optional(),
};

export const userCreateSchema = z.strictObject({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  role: appRoleSchema.default("STUDENT"),
});

export const userSelfUpdateSchema = z
  .strictObject(selfFields)
  .refine(hasAnyField, atLeastOne);

export const userPasswordChangeSchema = z
  .strictObject({
    currentPassword: z.string().min(1),
    newPassword: passwordSchema,
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    message: "Nowe hasło musi różnić się od obecnego",
    path: ["newPassword"],
  });

export const userAdminUpdateSchema = z
  .strictObject({
    ...selfFields,
    password: passwordSchema.optional(),
    role: appRoleSchema.optional(),
  })
  .refine(hasAnyField, atLeastOne);

export const userListQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
  role: appRoleSchema.optional(),
  q: z.string().trim().min(1).max(100).optional(),
});

export type UserCreateInput = z.infer<typeof userCreateSchema>;
export type UserPasswordChangeInput = z.infer<typeof userPasswordChangeSchema>;
export type UserAdminUpdateInput = z.infer<typeof userAdminUpdateSchema>;
export type UserListQuery = z.infer<typeof userListQuerySchema>;
