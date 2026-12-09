import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
} from "@tanstack/react-router";
import {
  ArrowLeft,
  CalendarDays,
  DoorOpen,
  LayoutDashboard,
  Users,
} from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";

export const Route = createFileRoute("/admin")({
  // Rodzic (__root) już zainicjalizował sesję, więc rola jest znana.
  beforeLoad: () => {
    if (useAuthStore.getState().user?.role !== "ADMIN") {
      throw redirect({ to: "/", replace: true });
    }
  },
  component: AdminLayout,
});

const NAV = [
  { to: "/admin", label: "Przegląd", icon: LayoutDashboard, exact: true },
  { to: "/admin/users", label: "Użytkownicy", icon: Users, exact: false },
  { to: "/admin/rooms", label: "Pokoje", icon: DoorOpen, exact: false },
  {
    to: "/admin/reservations",
    label: "Rezerwacje",
    icon: CalendarDays,
    exact: false,
  },
] as const;

function AdminLayout() {
  return (
    <div className="flex h-full flex-col gap-4 py-4 font-sans text-gray-800 lg:flex-row">
      <aside className="flex shrink-0 flex-col gap-2 rounded-[2rem] bg-white p-4 shadow-[0_8px_30px_rgb(0,0,0,0.04)] lg:w-60">
        <div className="mb-2 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0F5C4E] text-lg font-bold text-white">
            AT
          </div>
          <div>
            <p className="text-base leading-tight font-bold text-gray-900">
              Panel admina
            </p>
            <p className="text-xs font-medium text-gray-500">Kampus WNT</p>
          </div>
        </div>
        <nav className="flex gap-2 overflow-x-auto lg:flex-col">
          {NAV.map(({ to, label, icon: Icon, exact }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact }}
              className="flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold whitespace-nowrap text-gray-600 transition-colors hover:bg-[#F4F9F8] hover:text-[#0F5C4E]"
              activeProps={{ className: "bg-[#E6F0EE] text-[#0F5C4E]" }}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          ))}
        </nav>
        <Link
          to="/"
          className="mt-auto flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold text-gray-500 transition-colors hover:bg-[#F7F8FA] hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Wróć do kampusu
        </Link>
      </aside>

      <main className="min-h-0 flex-1 overflow-y-auto rounded-[2rem] bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
        <Outlet />
      </main>
    </div>
  );
}
