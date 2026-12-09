import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { ArrowLeft, LogOut } from "lucide-react";
import { PasswordForm } from "@/components/settings/PasswordForm";
import { ProfileForm } from "@/components/settings/ProfileForm";
import { useLogout } from "@/hooks/useLogout";
import { getApiErrorMessage } from "@/lib/apiErrors";
import { getMyProfile } from "@/services/usersApi";
import type { UserDto } from "@/types/users";

export const Route = createFileRoute("/settings")({
  component: SettingsPage,
});

function SettingsCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-5 rounded-[2rem] bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] sm:p-8">
      <div>
        <h2 className="text-xl font-bold text-gray-900">{title}</h2>
        {description && (
          <p className="mt-1 text-sm text-gray-500">{description}</p>
        )}
      </div>
      {children}
    </section>
  );
}

function SettingsPage() {
  const [user, setUser] = useState<UserDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);
  const handleLogout = useLogout();

  useEffect(() => {
    let cancelled = false;
    getMyProfile()
      .then((result) => {
        if (cancelled) return;
        setUser(result);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getApiErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  return (
    <div className="h-full overflow-y-auto py-4 font-sans text-gray-800">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-gray-900">Ustawienia</h1>
          <Link
            to="/"
            className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-600 shadow-sm transition-colors hover:text-[#0F5C4E]"
          >
            <ArrowLeft className="h-4 w-4" />
            Wróć do kampusu
          </Link>
        </div>

        {error && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-red-50 p-4 text-sm font-bold text-red-600">
            {error}
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="rounded-full bg-[#0F5C4E] px-5 py-2 text-white hover:bg-[#0B443A]"
            >
              Spróbuj ponownie
            </button>
          </div>
        )}

        {!user && !error && (
          <p className="py-8 text-center text-sm font-bold text-gray-500">
            Ładowanie…
          </p>
        )}

        {user && (
          <>
            <SettingsCard title="Profil">
              <ProfileForm key={user.id} user={user} onSaved={setUser} />
            </SettingsCard>
            <SettingsCard
              title="Hasło"
              description="Zmiana hasła nie wylogowuje innych urządzeń."
            >
              <PasswordForm />
            </SettingsCard>
            <SettingsCard title="Sesja">
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="flex w-fit items-center gap-2 rounded-full bg-red-50 px-5 py-2.5 text-sm font-bold text-red-600 transition-colors hover:bg-red-100"
              >
                <LogOut className="h-4 w-4" />
                Wyloguj
              </button>
            </SettingsCard>
          </>
        )}
      </div>
    </div>
  );
}
