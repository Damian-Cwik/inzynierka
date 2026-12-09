import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  Bookmark,
  Layers,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { logout } from "@/services/authApi";
import { canReserve } from "@/lib/roles";
import { useAuthStore } from "@/stores/useAuthStore";
import { BUILDINGS } from "@/lib/campus";
import type { Building, BuildingCode } from "@/types/campus";

interface DashboardHeaderProps {
  onOpenMyReservations?: () => void;
  building: Building;
  onBuildingChange: (code: BuildingCode) => void;
  activeFloor: number;
  onFloorChange: (floor: number) => void;
}

interface FloorButtonsProps extends DashboardHeaderProps {
  onAfterSelect?: () => void;
}

function useLogout(): () => Promise<void> {
  const navigate = useNavigate();

  return async () => {
    try {
      await logout();
    } catch {
      // clearAuth() wykonuje się w finally w authApi, więc kontynuujemy przekierowanie
    }
    await navigate({ to: "/auth", replace: true });
  };
}

function FloorButtons({
  building,
  activeFloor,
  onFloorChange,
  onAfterSelect,
}: FloorButtonsProps) {
  return (
    <div className="flex items-center gap-2 rounded-full border border-gray-50 bg-white p-1.5 shadow-[0_4px_20px_rgb(0,0,0,0.03)]">
      <Layers className="ml-3 h-4 w-4 shrink-0 text-gray-400" />
      {building.floors.map(({ level, label }) => (
        <button
          key={level}
          type="button"
          onClick={() => {
            onFloorChange(level);
            onAfterSelect?.();
          }}
          className={`rounded-full px-5 py-2 text-sm font-semibold whitespace-nowrap transition-all duration-300 ${
            activeFloor === level
              ? "bg-[#0F5C4E] text-white shadow-md"
              : "text-gray-500 hover:bg-gray-50"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function MobileFloorButtons({
  building,
  activeFloor,
  onFloorChange,
  onAfterSelect,
}: FloorButtonsProps) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {building.floors.map(({ level, label }) => (
        <button
          key={level}
          type="button"
          onClick={() => {
            onFloorChange(level);
            onAfterSelect?.();
          }}
          className={`rounded-2xl px-3 py-3 text-sm font-semibold whitespace-nowrap transition-all duration-300 ${
            activeFloor === level
              ? "bg-[#0F5C4E] text-white shadow-md"
              : "bg-[#F7F8FA] text-gray-600 hover:bg-gray-100"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function BuildingSwitch({
  building,
  onBuildingChange,
}: Pick<DashboardHeaderProps, "building" | "onBuildingChange">) {
  return (
    <div className="flex items-center gap-1 rounded-full border border-gray-50 bg-white p-1.5 shadow-[0_4px_20px_rgb(0,0,0,0.03)]">
      {BUILDINGS.map((b) => (
        <button
          key={b.code}
          type="button"
          aria-pressed={b.code === building.code}
          onClick={() => onBuildingChange(b.code)}
          className={`rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition-all duration-300 ${
            b.code === building.code
              ? "bg-[#0F5C4E] text-white shadow-md"
              : "text-gray-500 hover:bg-gray-50"
          }`}
        >
          Budynek {b.code}
        </button>
      ))}
    </div>
  );
}

function UserMenu() {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const user = useAuthStore((state) => state.user);
  const handleLogout = useLogout();

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent): void => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label="Menu użytkownika"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#E6F0EE] shadow-sm transition-all hover:ring-2 hover:ring-[#0F5C4E]/20"
      >
        <User className="h-5 w-5 text-[#0F5C4E]" />
      </button>

      {isOpen && (
        <div className="animate-in fade-in zoom-in-95 absolute top-full right-0 z-50 mt-3 w-72 origin-top-right rounded-3xl border border-gray-50 bg-white p-3 shadow-[0_20px_60px_rgb(0,0,0,0.1)] duration-150">
          <div className="flex items-center gap-3 rounded-2xl bg-[#F7F8FA] p-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E6F0EE]">
              <User className="h-5 w-5 text-[#0F5C4E]" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-gray-900">
                {user?.name ?? "Użytkownik"}
              </p>
              <p className="truncate text-xs font-medium text-gray-500">
                {user?.email ?? ""}
              </p>
            </div>
          </div>

          <div className="mt-2 flex flex-col gap-1">
            {user?.role === "ADMIN" && (
              <Link
                to="/admin"
                onClick={() => setIsOpen(false)}
                className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-[#F4F9F8] hover:text-[#0F5C4E]"
              >
                <ShieldCheck className="h-4 w-4" />
                Panel admina
              </Link>
            )}
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-[#F4F9F8] hover:text-[#0F5C4E]"
            >
              <Settings className="h-4 w-4" />
              Ustawienia
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50"
            >
              <LogOut className="h-4 w-4" />
              Wyloguj
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

interface MobileMenuProps extends DashboardHeaderProps {
  isOpen: boolean;
  onClose: () => void;
}

function MobileMenu({
  isOpen,
  onClose,
  onOpenMyReservations,
  building,
  onBuildingChange,
  activeFloor,
  onFloorChange,
}: MobileMenuProps) {
  const user = useAuthStore((state) => state.user);
  const userCanReserve = canReserve(user?.role);
  const handleLogout = useLogout();

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <div
      aria-hidden={!isOpen}
      className={`fixed inset-0 z-50 min-[1100px]:hidden ${isOpen ? "" : "pointer-events-none"}`}
    >
      <button
        type="button"
        tabIndex={isOpen ? 0 : -1}
        aria-label="Zamknij menu"
        onClick={onClose}
        className={`absolute inset-0 bg-gray-900/40 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
      />

      <nav
        className={`absolute inset-0 flex w-full flex-col bg-white transition-all duration-300 ease-out ${
          isOpen ? "visible translate-x-0" : "invisible translate-x-full"
        }`}
      >
        <div className="flex h-20 shrink-0 items-center justify-between px-6">
          <span className="text-lg font-bold text-gray-900">Menu</span>
          <button
            type="button"
            aria-label="Zamknij menu"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F7F8FA] text-gray-500 hover:text-gray-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-8 overflow-y-auto px-6 pb-6">
          <div className="flex items-center gap-4 rounded-3xl bg-[#F7F8FA] p-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#E6F0EE]">
              <User className="h-6 w-6 text-[#0F5C4E]" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-bold text-gray-900">
                {user?.name ?? "Użytkownik"}
              </p>
              <p className="truncate text-sm font-medium text-gray-500">
                {user?.email ?? ""}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <span className="text-xs font-bold tracking-wider text-gray-500 uppercase">
              Budynek
            </span>
            <BuildingSwitch
              building={building}
              onBuildingChange={onBuildingChange}
            />
          </div>

          <div className="flex flex-col gap-3">
            <span className="text-xs font-bold tracking-wider text-gray-500 uppercase">
              Kondygnacja
            </span>
            <MobileFloorButtons
              building={building}
              onBuildingChange={onBuildingChange}
              activeFloor={activeFloor}
              onFloorChange={onFloorChange}
              onAfterSelect={onClose}
            />
          </div>

          <div className="flex flex-col gap-2">
            {user?.role === "ADMIN" && (
              <Link
                to="/admin"
                onClick={onClose}
                className="flex w-full items-center gap-3 rounded-2xl bg-[#F7F8FA] px-4 py-3.5 text-sm font-bold text-gray-700 transition-colors hover:bg-[#F4F9F8] hover:text-[#0F5C4E]"
              >
                <ShieldCheck className="h-4 w-4" />
                Panel admina
              </Link>
            )}
            {userCanReserve && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenMyReservations?.();
                }}
                className="flex w-full items-center gap-3 rounded-2xl bg-[#F7F8FA] px-4 py-3.5 text-sm font-bold text-gray-700 transition-colors hover:bg-[#F4F9F8] hover:text-[#0F5C4E]"
              >
                <Bookmark className="h-4 w-4" />
                Moje Rezerwacje
              </button>
            )}
            <button
              type="button"
              className="flex w-full items-center gap-3 rounded-2xl bg-[#F7F8FA] px-4 py-3.5 text-sm font-bold text-gray-700 transition-colors hover:bg-[#F4F9F8] hover:text-[#0F5C4E]"
            >
              <Settings className="h-4 w-4" />
              Ustawienia
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="mt-auto flex w-full items-center justify-center gap-2 rounded-full bg-red-50 px-4 py-3.5 text-sm font-bold text-red-600 transition-colors hover:bg-red-100"
          >
            <LogOut className="h-4 w-4" />
            Wyloguj
          </button>
        </div>
      </nav>
    </div>
  );
}

export function DashboardHeader({
  onOpenMyReservations,
  building,
  onBuildingChange,
  activeFloor,
  onFloorChange,
}: DashboardHeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const userCanReserve = useAuthStore((state) => canReserve(state.user?.role));

  return (
    <>
      <header className="z-10 flex h-20 shrink-0 items-center justify-between bg-[#F7F8FA] px-4 min-[1100px]:px-8">
        <div className="flex items-center gap-3 min-[1100px]:w-1/3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#0F5C4E] text-lg font-bold text-white shadow-sm">
            AT
          </div>
          <div>
            <h1 className="text-base leading-tight font-bold text-gray-900">
              Kampus WNT
            </h1>
            <p className="text-sm leading-tight font-medium text-gray-500">
              Rezerwacja Przestrzeni
            </p>
          </div>
        </div>

        <div className="hidden items-center justify-center min-[1100px]:flex min-[1100px]:w-1/3">
          <div className="flex items-center gap-3">
            <BuildingSwitch
              building={building}
              onBuildingChange={onBuildingChange}
            />
            <FloorButtons
              building={building}
              onBuildingChange={onBuildingChange}
              activeFloor={activeFloor}
              onFloorChange={onFloorChange}
            />
          </div>
        </div>

        <div className="hidden items-center justify-end gap-3 min-[1100px]:flex min-[1100px]:w-1/3">
          {userCanReserve && (
            <button
              type="button"
              onClick={onOpenMyReservations}
              className="flex items-center gap-2 rounded-full border border-gray-50 bg-white px-5 py-2.5 text-sm font-bold whitespace-nowrap text-gray-600 shadow-[0_4px_20px_rgb(0,0,0,0.03)] transition-all hover:bg-[#F4F9F8] hover:text-[#0F5C4E]"
            >
              <Bookmark className="h-4 w-4" />
              Moje Rezerwacje
            </button>
          )}
          <UserMenu />
        </div>

        <button
          type="button"
          aria-label="Otwórz menu"
          onClick={() => setIsMenuOpen(true)}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-50 bg-white text-gray-600 shadow-[0_4px_20px_rgb(0,0,0,0.03)] min-[1100px]:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      <MobileMenu
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        onOpenMyReservations={onOpenMyReservations}
        building={building}
        onBuildingChange={onBuildingChange}
        activeFloor={activeFloor}
        onFloorChange={onFloorChange}
      />
    </>
  );
}
