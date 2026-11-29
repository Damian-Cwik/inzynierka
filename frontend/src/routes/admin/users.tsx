import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { UserFormModal } from "@/components/admin/UserFormModal";
import {
  ConfirmDialog,
  fieldClass,
  selectClass,
  Pagination,
  primaryButtonClass,
} from "@/components/admin/ui";
import { getApiErrorMessage } from "@/lib/apiErrors";
import { deleteUser, listUsers } from "@/services/usersApi";
import { useAuthStore } from "@/stores/useAuthStore";
import type { UserListData, UserListItem } from "@/types/users";

export const Route = createFileRoute("/admin/users")({
  component: AdminUsers,
});

const PAGE_SIZE = 20;

type RoleFilter = "" | "USER" | "ADMIN";

function AdminUsers() {
  const currentUserId = useAuthStore((state) => state.user?.id);
  const [data, setData] = useState<UserListData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState<string>("");
  const [query, setQuery] = useState<string>("");
  const [role, setRole] = useState<RoleFilter>("");
  const [offset, setOffset] = useState<number>(0);
  const [reloadKey, setReloadKey] = useState<number>(0);
  const [editing, setEditing] = useState<UserListItem | null | "new">(null);
  const [deleting, setDeleting] = useState<UserListItem | null>(null);
  const [isBusy, setIsBusy] = useState<boolean>(false);

  // Debounce wyszukiwania
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setOffset(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    listUsers({
      limit: PAGE_SIZE,
      offset,
      role: role || undefined,
      q: query || undefined,
    })
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(getApiErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [offset, role, query, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  const handleDelete = async (): Promise<void> => {
    if (!deleting) return;
    setIsBusy(true);
    try {
      await deleteUser(deleting.id);
      toast.success("Usunięto użytkownika");
      setDeleting(null);
      reload();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold text-gray-900">Użytkownicy</h2>
        <button
          type="button"
          className={`${primaryButtonClass} flex items-center gap-2`}
          onClick={() => setEditing("new")}
        >
          <Plus className="h-4 w-4" />
          Dodaj użytkownika
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          className={`${fieldClass} sm:max-w-xs`}
          placeholder="Szukaj po imieniu lub e-mailu…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className={`${selectClass} sm:max-w-[200px]`}
          value={role}
          onChange={(e) => {
            setRole(e.target.value as RoleFilter);
            setOffset(0);
          }}
        >
          <option value="">Wszystkie role</option>
          <option value="USER">Użytkownicy</option>
          <option value="ADMIN">Administratorzy</option>
        </select>
      </div>

      {error && (
        <p className="rounded-2xl bg-red-50 p-3 text-sm font-bold text-red-600">
          {error}
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-gray-100">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-[#F7F8FA] text-xs tracking-wider text-gray-500 uppercase">
            <tr>
              <th className="px-4 py-3">Użytkownik</th>
              <th className="px-4 py-3">Rola</th>
              <th className="px-4 py-3">Rezerwacje</th>
              <th className="px-4 py-3">Utworzono</th>
              <th className="px-4 py-3 text-right">Akcje</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {data?.users.map((user) => {
              const isSelf = user.id === currentUserId;
              return (
                <tr key={user.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-gray-900">
                      {user.name}
                      {isSelf && (
                        <span className="ml-2 text-xs font-medium text-gray-400">
                          (Ty)
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-gray-500">{user.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        user.role === "ADMIN"
                          ? "bg-[#E6F0EE] text-[#0F5C4E]"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {user.role === "ADMIN" ? "Admin" : "Użytkownik"}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium">
                    {user.reservationsCount}
                  </td>
                  <td className="px-4 py-3 text-gray-500">
                    {user.createdAt.slice(0, 10)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Link
                        to="/admin/reservations"
                        search={{ userId: user.id }}
                        aria-label={`Rezerwacje: ${user.name}`}
                        title="Zobacz rezerwacje"
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F7F8FA] text-gray-600 hover:text-[#0F5C4E]"
                      >
                        <CalendarDays className="h-4 w-4" />
                      </Link>
                      <button
                        type="button"
                        aria-label={`Edytuj: ${user.name}`}
                        title="Edytuj"
                        onClick={() => setEditing(user)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F7F8FA] text-gray-600 hover:text-[#0F5C4E]"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Usuń: ${user.name}`}
                        title={
                          isSelf ? "Nie możesz usunąć własnego konta" : "Usuń"
                        }
                        disabled={isSelf}
                        onClick={() => setDeleting(user)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {data && data.users.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center font-bold text-gray-500"
                >
                  Brak użytkowników.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {data && (
        <Pagination
          total={data.total}
          limit={data.limit}
          offset={data.offset}
          onChange={setOffset}
        />
      )}

      {editing !== null && (
        <UserFormModal
          user={editing === "new" ? null : editing}
          currentUserId={currentUserId}
          onClose={() => setEditing(null)}
          onSaved={reload}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Usunąć użytkownika?"
          message={`Konto ${deleting.email} oraz wszystkie jego rezerwacje (${deleting.reservationsCount}) zostaną trwale usunięte.`}
          confirmLabel="Usuń"
          isBusy={isBusy}
          onConfirm={() => void handleDelete()}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
