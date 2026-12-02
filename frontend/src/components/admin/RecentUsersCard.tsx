import { Link } from "@tanstack/react-router";
import { AdminCard, EmptyHint } from "./ui";
import { ROLE_BADGE_CLASS, ROLE_LABELS } from "@/lib/roles";
import type { AdminStats } from "@/types/admin";

export function RecentUsersCard({
  users,
}: {
  users: AdminStats["recentUsers"];
}) {
  return (
    <AdminCard
      title="Ostatnio zarejestrowani"
      action={
        <Link
          to="/admin/users"
          className="text-xs font-bold text-[#0F5C4E] hover:underline"
        >
          Wszyscy
        </Link>
      }
    >
      {users.length === 0 ? (
        <EmptyHint>Brak użytkowników</EmptyHint>
      ) : (
        <ul className="flex flex-col gap-2">
          {users.map((user) => (
            <li key={user.id}>
              <Link
                to="/admin/users"
                className="flex items-center justify-between gap-3 rounded-2xl bg-white p-3 transition-colors hover:bg-[#F4F9F8]"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-gray-900">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-gray-500">
                    {user.email}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${ROLE_BADGE_CLASS[user.role]}`}
                  >
                    {ROLE_LABELS[user.role]}
                  </span>
                  <p className="mt-1 text-[11px] text-gray-400">
                    {user.createdAt.slice(0, 10)}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </AdminCard>
  );
}
