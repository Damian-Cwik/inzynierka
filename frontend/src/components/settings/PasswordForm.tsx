import { useState } from "react";
import type { FormEvent } from "react";
import { toast } from "sonner";
import { Field, fieldClass, primaryButtonClass } from "@/components/admin/ui";
import { getApiErrorMessage } from "@/lib/apiErrors";
import { validatePasswordForm } from "@/lib/passwordForm";
import { changeMyPassword } from "@/services/usersApi";

export function PasswordForm() {
  const [currentPassword, setCurrentPassword] = useState<string>("");
  const [newPassword, setNewPassword] = useState<string>("");
  const [confirmPassword, setConfirmPassword] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState<boolean>(false);

  const handleSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    const validationError = validatePasswordForm({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    setError(validationError);
    if (validationError) return;

    setIsBusy(true);
    try {
      await changeMyPassword({ currentPassword, newPassword });
      toast.success("Hasło zostało zmienione");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      setError(getApiErrorMessage(err));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="flex flex-col gap-4"
    >
      <Field label="Obecne hasło">
        <input
          type="password"
          className={fieldClass}
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
      </Field>
      <Field label="Nowe hasło">
        <input
          type="password"
          className={fieldClass}
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          autoComplete="new-password"
          minLength={8}
          maxLength={32}
          required
        />
      </Field>
      <Field label="Powtórz nowe hasło">
        <input
          type="password"
          className={fieldClass}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          autoComplete="new-password"
          required
        />
      </Field>
      {error && (
        <p className="rounded-2xl bg-red-50 p-3 text-sm font-bold text-red-600">
          {error}
        </p>
      )}
      <div className="flex justify-end">
        <button type="submit" className={primaryButtonClass} disabled={isBusy}>
          Zmień hasło
        </button>
      </div>
    </form>
  );
}
