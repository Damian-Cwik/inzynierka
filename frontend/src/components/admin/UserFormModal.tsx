import { useState } from "react";
import type { FormEvent } from "react";
import { toast } from "sonner";
import { ZodError } from "zod";
import { getApiErrorMessage } from "@/lib/apiErrors";
import { ROLE_LABELS, USER_ROLES } from "@/lib/roles";
import type { UserRole } from "@/types/auth";
import { createUser, updateUser } from "@/services/usersApi";
import type { UserListItem } from "@/types/users";
import {
  AdminModal,
  Field,
  fieldClass,
  primaryButtonClass,
  secondaryButtonClass,
  selectClass,
} from "./ui";

interface UserFormModalProps {
  /** null = tworzenie nowego użytkownika. */
  user: UserListItem | null;
  currentUserId: string | undefined;
  onClose: () => void;
  onSaved: () => void;
}

export function UserFormModal({
  user,
  currentUserId,
  onClose,
  onSaved,
}: UserFormModalProps) {
  const isEdit = user !== null;
  const isSelf = user?.id === currentUserId;
  const [name, setName] = useState<string>(user?.name ?? "");
  const [email, setEmail] = useState<string>(user?.email ?? "");
  const [password, setPassword] = useState<string>("");
  const [role, setRole] = useState<UserRole>(user?.role ?? "STUDENT");
  const [isBusy, setIsBusy] = useState<boolean>(false);

  const handleSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    setIsBusy(true);
    try {
      if (user) {
        await updateUser(user.id, {
          name: name !== user.name ? name : undefined,
          email: email !== user.email ? email : undefined,
          password: password || undefined,
          role: role !== user.role ? role : undefined,
        });
        toast.success("Zapisano zmiany");
      } else {
        await createUser({ name, email, password, role });
        toast.success("Utworzono użytkownika");
      }
      onSaved();
      onClose();
    } catch (err: unknown) {
      toast.error(
        err instanceof ZodError
          ? (err.issues[0]?.message ?? "Niepoprawne dane")
          : getApiErrorMessage(err),
      );
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <AdminModal
      title={isEdit ? "Edytuj użytkownika" : "Nowy użytkownik"}
      onClose={onClose}
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-4"
      >
        <Field label="Imię i nazwisko">
          <input
            className={fieldClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </Field>
        <Field label="E-mail">
          <input
            type="email"
            className={fieldClass}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Field>
        <Field label={isEdit ? "Nowe hasło (opcjonalnie)" : "Hasło"}>
          <input
            type="password"
            className={fieldClass}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required={!isEdit}
            minLength={8}
            maxLength={32}
            autoComplete="new-password"
          />
        </Field>
        <Field label="Rola">
          <select
            className={selectClass}
            value={role}
            disabled={isSelf}
            onChange={(e) => setRole(e.target.value as UserRole)}
          >
            {USER_ROLES.map((value) => (
              <option key={value} value={value}>
                {ROLE_LABELS[value]}
              </option>
            ))}
          </select>
          {isSelf && (
            <span className="text-xs text-gray-500">
              Nie możesz zmienić własnej roli.
            </span>
          )}
        </Field>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className={secondaryButtonClass}
            onClick={onClose}
            disabled={isBusy}
          >
            Anuluj
          </button>
          <button
            type="submit"
            className={primaryButtonClass}
            disabled={isBusy}
          >
            Zapisz
          </button>
        </div>
      </form>
    </AdminModal>
  );
}
