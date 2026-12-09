import * as z from "zod";
import { userRoleSchema } from "./auth";

export const userDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: userRoleSchema,
  createdAt: z.string(),
});

export const userListItemSchema = userDtoSchema.extend({
  reservationsCount: z.number().int(),
});

export const userResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({ user: userDtoSchema }),
});

export const userListResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    users: z.array(userListItemSchema),
    total: z.number().int(),
    limit: z.number().int(),
    offset: z.number().int(),
  }),
});

export const emptyResponseSchema = z.object({
  success: z.literal(true),
  data: z.null(),
});

const nameInputSchema = z
  .string()
  .trim()
  .min(2, "Imię musi mieć co najmniej 2 znaki")
  .max(50, "Imię może mieć maksymalnie 50 znaków");

const emailInputSchema = z.email("Podaj poprawny adres e-mail");

const passwordInputSchema = z
  .string()
  .min(8, "Hasło musi mieć minimum 8 znaków")
  .max(32, "Hasło może mieć maksymalnie 32 znaki");

export const updateProfileInputSchema = z
  .strictObject({
    name: nameInputSchema.optional(),
    email: emailInputSchema.optional(),
  })
  .refine((data) => data.name !== undefined || data.email !== undefined, {
    error: "Podaj przynajmniej jedno pole do zmiany",
  });

export const createUserInputSchema = z.strictObject({
  name: nameInputSchema,
  email: emailInputSchema,
  password: passwordInputSchema,
  role: userRoleSchema.default("STUDENT"),
});

export const updateUserInputSchema = z
  .strictObject({
    name: nameInputSchema.optional(),
    email: emailInputSchema.optional(),
    password: passwordInputSchema.optional(),
    role: userRoleSchema.optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.email !== undefined ||
      data.password !== undefined ||
      data.role !== undefined,
    { error: "Podaj przynajmniej jedno pole do zmiany" },
  );

export const changePasswordInputSchema = z
  .strictObject({
    currentPassword: z.string().min(1, "Podaj obecne hasło"),
    newPassword: passwordInputSchema,
  })
  .refine((data) => data.currentPassword !== data.newPassword, {
    error: "Nowe hasło musi różnić się od obecnego",
    path: ["newPassword"],
  });

export const listUsersParamsSchema = z.object({
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).optional(),
  role: userRoleSchema.optional(),
  q: z.string().trim().min(1).max(100).optional(),
});

export type UserListItem = z.infer<typeof userListItemSchema>;
export type UserDto = z.infer<typeof userDtoSchema>;
export type UserListData = z.infer<typeof userListResponseSchema>["data"];
export type UpdateProfileInput = z.infer<typeof updateProfileInputSchema>;
export type CreateUserInput = z.input<typeof createUserInputSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordInputSchema>;
export type UpdateUserInput = z.infer<typeof updateUserInputSchema>;
export type ListUsersParams = z.infer<typeof listUsersParamsSchema>;
