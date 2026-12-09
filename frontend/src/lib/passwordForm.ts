import { changePasswordInputSchema } from "@/types/users";

export interface PasswordFormValues {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export function validatePasswordForm(
  values: PasswordFormValues,
): string | null {
  const parsed = changePasswordInputSchema.safeParse({
    currentPassword: values.currentPassword,
    newPassword: values.newPassword,
  });
  if (!parsed.success) {
    return parsed.error.issues[0]?.message ?? "Niepoprawne dane";
  }
  if (values.newPassword !== values.confirmPassword) {
    return "Hasła nie są takie same";
  }
  return null;
}
