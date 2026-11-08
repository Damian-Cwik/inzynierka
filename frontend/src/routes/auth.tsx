import { useEffect, useState, type SubmitEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Building2, Lock, Mail, User } from "lucide-react";
import * as z from "zod";
import { toast } from "sonner";
import { Card, CardContent, CardHeader } from "../components/ui/card";
import { Label } from "../components/ui/label";
import { Button } from "@/components/ui/button";
import { IconInput } from "@/components/IconInput";
import { login, register } from "@/services/authApi";
import { getApiErrorMessage } from "@/lib/apiErrors";
import { useAuthStore } from "@/stores/useAuthStore";

export const Route = createFileRoute("/auth")({
  component: Auth,
});

const baseAuthSchema = z.object({
  email: z.email({ error: "Podaj poprawny adres e-mail" }),

  password: z
    .string()
    .min(8, { error: "Hasło musi mieć co najmniej 8 znaków" })
    .max(32, { error: "Hasło może mieć maksymalnie 32 znaki" }),
});

export const registerSchema = z
  .object({
    ...baseAuthSchema.shape,
    name: z.string().min(2, { error: "Imię musi mieć co najmniej 2 znaki" }),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    error: "Podane hasła nie są identyczne",
    path: ["confirmPassword"],
  });

function Auth() {
  const [isSignUp, setIsSignUp] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    if (user) {
      void navigate({ to: "/", replace: true });
    }
  }, [user, navigate]);

  const submitForm = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (isSubmitting) {
      return;
    }

    const formData = new FormData(e.currentTarget);
    const rawData = Object.fromEntries(formData.entries());

    if (isSignUp) {
      const parsedData = registerSchema.safeParse(rawData);

      if (!parsedData.success) {
        toast.error(z.prettifyError(parsedData.error));
        return;
      }

      setIsSubmitting(true);
      try {
        const { name, email, password } = parsedData.data;
        await register({ name, email, password });
        toast.success("Zarejestrowano pomyślnie.");
        await navigate({ to: "/", replace: true });
      } catch (error: unknown) {
        toast.error(getApiErrorMessage(error));
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    const parsedData = baseAuthSchema.safeParse(rawData);

    if (!parsedData.success) {
      toast.error(z.prettifyError(parsedData.error));
      return;
    }

    setIsSubmitting(true);
    try {
      await login(parsedData.data);
      toast.success("Zalogowano pomyślnie.");
      await navigate({ to: "/", replace: true });
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-between bg-[#F7F8FA] p-4 font-sans selection:bg-[#0F5C4E] selection:text-white sm:p-8">
      <div className="flex-1"></div>

      <Card className="flex w-full max-w-5xl flex-col overflow-hidden rounded-[2.5rem] border-none bg-white py-0 shadow-[0_20px_60px_rgb(0,0,0,0.05)] md:flex-row">
        <div className="hidden w-5/12 flex-col justify-between bg-[#0F5C4E] bg-linear-to-br from-[#0F5C4E] to-[#10B981]/20 p-12 md:flex">
          <div>
            <div className="mb-12 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-xl font-black text-[#0F5C4E] shadow-lg">
                AT
              </div>
              <span className="text-xl font-bold tracking-tight text-white">
                Kampus WNT
              </span>
            </div>

            <h1 className="mb-6 text-4xl leading-tight font-bold text-white">
              Inteligentne <br /> zarządzanie <br /> przestrzenią.
            </h1>

            <p className="max-w-xs text-sm leading-relaxed font-medium text-[#D0E3DF]">
              System rezerwacji sal, laboratoriów oraz wizualizacji obłożenia
              dla studentów i wykładowców Akademii Tarnowskiej.
            </p>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
            <Building2 className="h-8 w-8 shrink-0 text-[#10B981]" />
            <div>
              <p className="text-sm font-bold text-white">
                Wydział Nauk Technicznych
              </p>
              <p className="text-xs text-[#D0E3DF]">Dostęp do infrastruktury</p>
            </div>
          </div>
        </div>

        <div className="flex w-full flex-col justify-center p-8 sm:p-14 md:w-7/12 lg:px-24">
          <div className="mx-auto w-full max-w-sm">
            <CardHeader className="mb-10 p-0">
              <h2 className="mb-2 text-3xl font-bold text-gray-900 transition-all">
                {!isSignUp ? "Witaj ponownie" : "Utwórz konto"}
              </h2>
              <p className="text-sm font-medium text-gray-500">
                {!isSignUp
                  ? "Zaloguj się, aby zarządzać swoimi rezerwacjami."
                  : "Zarejestruj się w systemie przestrzeni WNT."}
              </p>
            </CardHeader>

            <CardContent className="p-0">
              <form className="flex flex-col gap-4" onSubmit={submitForm}>
                {isSignUp && (
                  <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                    <Label className="mb-1.5 ml-1 text-xs font-bold tracking-wider text-gray-700 uppercase">
                      Imię i Nazwisko
                    </Label>
                    <IconInput
                      Icon={User}
                      placeholder="Jan Kowalski"
                      type="text"
                      name="name"
                    />
                  </div>
                )}

                <div>
                  <Label className="mb-1.5 ml-1 text-xs font-bold tracking-wider text-gray-700 uppercase">
                    Adres e-mail
                  </Label>
                  <IconInput
                    Icon={Mail}
                    placeholder="jan.kowalski@uczelnia.edu.pl"
                    type="email"
                    name="email"
                  />
                </div>

                <div>
                  <div className="mb-1.5 ml-1 flex items-center justify-between">
                    <Label className="text-xs font-bold tracking-wider text-gray-700 uppercase">
                      Hasło
                    </Label>
                  </div>
                  <IconInput
                    Icon={Lock}
                    placeholder="••••••••"
                    type="password"
                    name="password"
                  />
                </div>

                {isSignUp && (
                  <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                    <Label className="mb-1.5 ml-1 text-xs font-bold tracking-wider text-gray-700 uppercase">
                      Powtórz hasło
                    </Label>
                    <IconInput
                      Icon={Lock}
                      placeholder="••••••••"
                      type="password"
                      name="confirmPassword"
                    />
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#0F5C4E] py-6 text-sm font-bold text-white shadow-lg shadow-[#0F5C4E]/20 transition-colors hover:bg-[#0B443A]"
                >
                  <span>
                    {isSubmitting
                      ? "Proszę czekać..."
                      : isSignUp
                        ? "Zarejestruj się"
                        : "Zaloguj się"}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>

              <p className="mt-8 text-center text-sm font-medium text-gray-500">
                {isSignUp ? "Masz już konto?" : "Nie masz jeszcze konta?"}{" "}
                <button
                  type="button"
                  className="font-bold text-[#0F5C4E] transition-all hover:underline"
                  onClick={() => setIsSignUp((prevState) => !prevState)}
                >
                  {isSignUp ? "Zaloguj się" : "Zarejestruj się"}
                </button>
              </p>
            </CardContent>
          </div>
        </div>
      </Card>

      <div className="mt-8 flex flex-1 items-end pb-2 text-center text-xs font-medium text-gray-400">
        © 2026 Akademia Tarnowska. Wszelkie prawa zastrzeżone.
      </div>
    </div>
  );
}
