import { Link } from "@tanstack/react-router";
import { AdminCard, EmptyHint } from "./ui";
import type { AdminStats } from "@/types/admin";

export function TodayCard({ today }: { today: AdminStats["today"] }) {
  return (
    <AdminCard
      title="Dzisiaj w kampusie"
      action={
        <Link
          to="/admin/reservations"
          search={{ from: today.date, to: today.date }}
          className="text-xs font-bold text-[#0F5C4E] hover:underline"
        >
          Zobacz wszystkie
        </Link>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white p-3">
          <p className="text-2xl font-bold text-[#0F5C4E]">
            {today.roomsOccupiedNow}
          </p>
          <p className="text-xs font-medium text-gray-500">Zajęte sale teraz</p>
        </div>
        <div className="rounded-2xl bg-white p-3">
          <p className="text-2xl font-bold text-[#0F5C4E]">
            {today.reservationsCount}
          </p>
          <p className="text-xs font-medium text-gray-500">
            Rezerwacje dzisiaj
          </p>
        </div>
      </div>

      {today.upcoming.length === 0 ? (
        <EmptyHint>Brak kolejnych rezerwacji na dziś</EmptyHint>
      ) : (
        <ul className="flex flex-col gap-2">
          {today.upcoming.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-2xl bg-white p-3"
            >
              <span className="shrink-0 text-xs font-bold text-[#0F5C4E]">
                {item.start}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-gray-900">
                  {item.title}
                </p>
                <p className="truncate text-xs text-gray-500">
                  {item.roomSignature} · {item.userName}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </AdminCard>
  );
}
