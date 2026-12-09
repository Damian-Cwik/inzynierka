import { useState } from "react";
import type { FormEvent } from "react";
import { toast } from "sonner";
import { ZodError } from "zod";
import { Field, fieldClass, primaryButtonClass } from "@/components/admin/ui";
import { getApiErrorMessage } from "@/lib/apiErrors";
import { ROLE_BADGE_CLASS, ROLE_LABELS } from "@/lib/roles";
import { updateMyProfile } from "@/services/usersApi";
import type { UserDto } from "@/types/users";

interface ProfileFormProps {
  user: UserDto;
  onSaved: (user: UserDto) => void;
}

export function ProfileForm({ user, onSaved }: ProfileFormProps) {
  const [name, setName] = useState<string>(user.name);
  const [email, setEmail] = useState<string>(user.email);
  const [isBusy, setIsBusy] = useState<boolean>(false);

  const hasChanges = name.trim() !== user.name || email !== user.email;

  const handleSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    setIsBusy(true);
    try {
      const updated = await updateMyProfile({
        name: name.trim() !== user.name ? name : undefined,
        email: email !== user.email ? email : undefined,
      });
      toast.success("Zapisano zmiany");
      onSaved(updated);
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
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 text-sm">
        <dt className="font-medium text-gray-400">Rola</dt>
        <dd>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${ROLE_BADGE_CLASS[user.role]}`}
          >
            {ROLE_LABELS[user.role]}
          </span>
        </dd>
        <dt className="font-medium text-gray-400">Konto utworzone</dt>
        <dd className="font-bold text-gray-800">
          {user.createdAt.slice(0, 10)}
        </dd>
      </dl>
      <div className="flex justify-end">
        <button
          type="submit"
          className={primaryButtonClass}
          disabled={isBusy || !hasChanges}
        >
          Zapisz zmiany
        </button>
      </div>
    </form>
  );
}
