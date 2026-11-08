import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, Lock, User, ArrowRight, Building2 } from "lucide-react";

export const Route = createFileRoute("/auth-demo")({
  component: AuthIndex,
});

function AuthIndex() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Submit:", { isLogin, email, password, name });
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#F7F8FA] p-4 font-sans selection:bg-[#0F5C4E] selection:text-white sm:p-8">
      {/* GŁÓWNA KARTA */}
      <div className="relative flex min-h-[580px] w-full max-w-5xl flex-col overflow-hidden rounded-[2.5rem] bg-white shadow-[0_20px_60px_rgb(0,0,0,0.05)] md:flex-row">
        {/* LEWA STRONA: BRANDING */}
        <div className="relative hidden w-5/12 flex-col justify-between overflow-hidden bg-[#0F5C4E] p-12 md:flex">
          <div className="absolute -top-32 -left-32 h-96 w-96 rounded-full bg-white opacity-5 blur-3xl"></div>
          <div className="absolute -right-32 -bottom-32 h-96 w-96 rounded-full bg-[#10B981] opacity-10 blur-3xl"></div>

          <div className="relative z-10">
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

          <div className="relative z-10 flex items-center gap-4 rounded-2xl border border-white/10 bg-white/10 p-4 backdrop-blur-sm">
            <Building2 className="h-8 w-8 text-[#10B981]" />
            <div>
              <p className="text-sm font-bold text-white">
                Wydział Nauk Technicznych
              </p>
              <p className="text-xs text-[#D0E3DF]">Dostęp do infrastruktury</p>
            </div>
          </div>
        </div>

        {/* PRAWA STRONA: FORMULARZ */}
        <div className="relative flex w-full flex-col justify-center bg-white p-8 sm:p-14 md:w-7/12 lg:px-24">
          <div className="mx-auto w-full max-w-sm">
            {/* Nagłówek */}
            <div className="mb-10">
              <h2 className="mb-2 text-3xl font-bold text-gray-900 transition-all">
                {isLogin ? "Witaj ponownie" : "Utwórz konto"}
              </h2>
              <p className="text-sm font-medium text-gray-500">
                {isLogin
                  ? "Zaloguj się, aby zarządzać swoimi rezerwacjami."
                  : "Zarejestruj się w systemie przestrzeni WNT."}
              </p>
            </div>

            {/* Formularz */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div className="animate-in fade-in slide-in-from-top-2 space-y-1.5 duration-300">
                  <label className="ml-1 text-xs font-bold tracking-wider text-gray-700 uppercase">
                    Imię i nazwisko
                  </label>
                  <div className="relative">
                    <User className="absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Jan Kowalski"
                      required={!isLogin}
                      className="w-full rounded-full border border-gray-100 bg-[#F7F8FA] py-3.5 pr-4 pl-12 text-sm font-medium transition-all focus:border-[#0F5C4E]/30 focus:ring-2 focus:ring-[#0F5C4E]/20 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="ml-1 text-xs font-bold tracking-wider text-gray-700 uppercase">
                  Adres E-mail
                </label>
                <div className="relative">
                  <Mail className="absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jan.kowalski@uczelnia.edu.pl"
                    required
                    className="w-full rounded-full border border-gray-100 bg-[#F7F8FA] py-3.5 pr-4 pl-12 text-sm font-medium transition-all focus:border-[#0F5C4E]/30 focus:ring-2 focus:ring-[#0F5C4E]/20 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="ml-1 flex items-center justify-between">
                  <label className="text-xs font-bold tracking-wider text-gray-700 uppercase">
                    Hasło
                  </label>
                  {isLogin && (
                    <a
                      href="#"
                      className="text-xs font-bold text-[#0F5C4E] hover:underline"
                    >
                      Zapomniałeś hasła?
                    </a>
                  )}
                </div>
                <div className="relative">
                  <Lock className="absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-gray-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    className="w-full rounded-full border border-gray-100 bg-[#F7F8FA] py-3.5 pr-4 pl-12 text-sm font-medium transition-all focus:border-[#0F5C4E]/30 focus:ring-2 focus:ring-[#0F5C4E]/20 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#0F5C4E] py-4 text-sm font-bold text-white shadow-lg shadow-[#0F5C4E]/20 transition-colors hover:bg-[#0B443A]"
              >
                {isLogin ? "Zaloguj się" : "Zarejestruj się"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <p className="mt-8 text-center text-sm font-medium text-gray-500">
              {isLogin ? "Nie masz jeszcze konta? " : "Masz już konto? "}
              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="font-bold text-[#0F5C4E] transition-all hover:underline"
              >
                {isLogin ? "Zarejestruj się" : "Zaloguj się"}
              </button>
            </p>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute bottom-6 w-full text-center text-xs font-medium text-gray-400">
        © 2026 Akademia Tarnowska. Wszelkie prawa zastrzeżone.
      </div>
    </div>
  );
}
