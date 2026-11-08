import { Link } from "@tanstack/react-router";
import { AdminCard, EmptyHint } from "./ui";
import { formatDateLabel } from "@/lib/date";
import type { AdminStats } from "@/types/admin";

export function RecentReservationsCard({
  reservations,
}: {
  reservations: AdminStats["recentReservations"];
}) {
  return (
    <AdminCard
      title="Ostatnio dodane rezerwacje"
      action={
        <Link
          to="/admin/reservations"
          className="text-xs font-bold text-[#0F5C4E] hover:underline"
        >
          Wszystkie
        </Link>
      }
    >
      {reservations.length === 0 ? (
        <EmptyHint>Brak rezerwacji</EmptyHint>
      ) : (
        <ul className="flex flex-col gap-2">
          {reservations.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-gray-900">
                  {item.title}
                </p>
                <p className="truncate text-xs text-gray-500">
                  {item.userName} · {item.roomSignature}
                </p>
              </div>
              <p className="shrink-0 text-right text-xs font-medium text-gray-500">
                {formatDateLabel(item.date)}
                <br />
                {item.start} - {item.end}
              </p>
            </li>
          ))}
        </ul>
      )}
    </AdminCard>
  );
}
