import * as z from "zod";

export const USER_ROLES = ["STUDENT", "LECTURER", "ADMIN"] as const;

export const userRoleSchema = z.enum(USER_ROLES);

export const authUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: userRoleSchema,
});

export const authSessionResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    accessToken: z.string().min(1),
    user: authUserSchema,
  }),
});

export const apiErrorResponseSchema = z.object({
  success: z.literal(false),
  error: z.string(),
});

export const loginInputSchema = z.object({
  email: z.email("Podaj poprawny adres e-mail"),
  password: z.string().min(8, "Hasło musi mieć minimum 8 znaków"),
});

export const registerInputSchema = loginInputSchema.extend({
  name: z
    .string()
    .min(2, "Imię musi mieć co najmniej 2 znaki")
    .max(50, "Imię może mieć maksymalnie 50 znaków"),
});

export type UserRole = z.infer<typeof userRoleSchema>;
export type AuthUser = z.infer<typeof authUserSchema>;
export type AuthSessionResponse = z.infer<typeof authSessionResponseSchema>;
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;
export type LoginInput = z.infer<typeof loginInputSchema>;
export type RegisterInput = z.infer<typeof registerInputSchema>;
