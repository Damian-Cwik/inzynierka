import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";
import { RecentReservationsCard } from "@/components/admin/RecentReservationsCard";
import { RecentUsersCard } from "@/components/admin/RecentUsersCard";
import { TodayCard } from "@/components/admin/TodayCard";
import { AdminCard } from "@/components/admin/ui";
import { getApiErrorMessage } from "@/lib/apiErrors";
import { getAdminStats } from "@/services/adminApi";
import type { AdminStats } from "@/types/admin";

// recharts jest ciężki - ładujemy go dopiero w panelu admina.
const ReservationsChart = lazy(() =>
  import("@/components/admin/ReservationsChart").then((m) => ({
    default: m.ReservationsChart,
  })),
);

export const Route = createFileRoute("/admin/")({
  component: AdminOverview,
});

function AdminOverview() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getAdminStats()
      .then(setStats)
      .catch((err: unknown) => setError(getApiErrorMessage(err)));
  }, []);

  const tiles = stats
    ? [
        { label: "Użytkownicy", value: stats.usersTotal },
        { label: "Administratorzy", value: stats.adminsTotal },
        { label: "Wszystkie rezerwacje", value: stats.reservationsTotal },
        { label: "Nadchodzące rezerwacje", value: stats.upcomingReservations },
      ]
    : [];

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-2xl font-bold text-gray-900">Przegląd</h2>
      {error && (
        <p className="rounded-2xl bg-red-50 p-3 text-sm font-bold text-red-600">
          {error}
        </p>
      )}
      {!stats && !error && (
        <p className="text-sm font-bold text-gray-500">Ładowanie…</p>
      )}

      {stats && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {tiles.map((tile) => (
              <div key={tile.label} className="rounded-3xl bg-[#F7F8FA] p-5">
                <p className="text-xs font-bold tracking-wider text-gray-500 uppercase">
                  {tile.label}
                </p>
                <p className="mt-2 text-3xl font-bold text-[#0F5C4E]">
                  {tile.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <AdminCard
              title="Rezerwacje: 7 dni wstecz i 7 dni do przodu"
              className="lg:col-span-2"
            >
              <Suspense
                fallback={
                  <p className="py-16 text-center text-sm font-bold text-gray-500">
                    Ładowanie wykresu…
                  </p>
                }
              >
                <ReservationsChart
                  data={stats.reservationsByDay}
                  today={stats.today.date}
                />
              </Suspense>
            </AdminCard>
            <TodayCard today={stats.today} />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <RecentUsersCard users={stats.recentUsers} />
            <RecentReservationsCard reservations={stats.recentReservations} />
          </div>
        </>
      )}
    </div>
  );
}
