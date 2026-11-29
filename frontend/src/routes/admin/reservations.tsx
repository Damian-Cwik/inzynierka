import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import * as z from "zod";
import { ReservationEditModal } from "@/components/admin/ReservationEditModal";
import {
  ConfirmDialog,
  fieldClass,
  Pagination,
  selectClass,
} from "@/components/admin/ui";
import { getApiErrorMessage } from "@/lib/apiErrors";
import { formatDateLabel } from "@/lib/date";
import { getAdminRooms, listAdminReservations } from "@/services/adminApi";
import { cancelReservation } from "@/services/bookingApi";
import { listUsers } from "@/services/usersApi";
import type {
  AdminReservation,
  AdminReservationList,
  AdminRoom,
} from "@/types/admin";
import type { UserListItem } from "@/types/users";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const Route = createFileRoute("/admin/reservations")({
  validateSearch: z.object({
    userId: z.string().optional(),
    from: z.string().regex(DATE_RE).optional(),
    to: z.string().regex(DATE_RE).optional(),
  }),
  component: AdminReservations,
});

const PAGE_SIZE = 25;

function AdminReservations() {
  const { userId, from: initialFrom, to: initialTo } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });

  const [data, setData] = useState<AdminReservationList | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [rooms, setRooms] = useState<AdminRoom[]>([]);
  const [roomId, setRoomId] = useState<string>("");
  const [from, setFrom] = useState<string>(initialFrom ?? "");
  const [to, setTo] = useState<string>(initialTo ?? "");
  const [search, setSearch] = useState<string>("");
  const [query, setQuery] = useState<string>("");
  const [offset, setOffset] = useState<number>(0);
  const [reloadKey, setReloadKey] = useState<number>(0);
  const [editing, setEditing] = useState<AdminReservation | null>(null);
  const [deleting, setDeleting] = useState<AdminReservation | null>(null);
  const [isBusy, setIsBusy] = useState<boolean>(false);

  useEffect(() => {
    listUsers({ limit: 100 })
      .then((result) => setUsers(result.users))
      .catch(() => undefined);
    getAdminRooms()
      .then(setRooms)
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setOffset(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let cancelled = false;
    listAdminReservations({
      userId,
      roomId: roomId || undefined,
      from: from || undefined,
      to: to || undefined,
      q: query || undefined,
      limit: PAGE_SIZE,
      offset,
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
  }, [userId, roomId, from, to, query, offset, reloadKey]);

  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  const handleDelete = async (): Promise<void> => {
    if (!deleting) return;
    setIsBusy(true);
    try {
      await cancelReservation(deleting.id);
      toast.success("Rezerwacja anulowana");
      setDeleting(null);
      reload();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setIsBusy(false);
    }
  };

  const resetPage = (): void => setOffset(0);

  return (
    <div className="flex flex-col gap-5">
      <h2 className="text-2xl font-bold text-gray-900">Rezerwacje</h2>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <select
          className={selectClass}
          aria-label="Użytkownik"
          value={userId ?? ""}
          onChange={(e) => {
            resetPage();
            void navigate({
              search: { userId: e.target.value || undefined },
              replace: true,
            });
          }}
        >
          <option value="">Wszyscy użytkownicy</option>
          {userId && !users.some((u) => u.id === userId) && (
            <option value={userId}>Wybrany użytkownik</option>
          )}
          {users.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name} ({user.email})
            </option>
          ))}
        </select>
        <select
          className={selectClass}
          aria-label="Sala"
          value={roomId}
          onChange={(e) => {
            setRoomId(e.target.value);
            resetPage();
          }}
        >
          <option value="">Wszystkie sale</option>
          {rooms.map((room) => (
            <option key={room.id} value={room.id}>
              {room.signature} - {room.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          className={fieldClass}
          aria-label="Od dnia"
          value={from}
          onChange={(e) => {
            setFrom(e.target.value);
            resetPage();
          }}
        />
        <input
          type="date"
          className={fieldClass}
          aria-label="Do dnia"
          value={to}
          onChange={(e) => {
            setTo(e.target.value);
            resetPage();
          }}
        />
        <input
          className={fieldClass}
          placeholder="Szukaj w tytule…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {error && (
        <p className="rounded-2xl bg-red-50 p-3 text-sm font-bold text-red-600">
          {error}
        </p>
      )}

      <div className="overflow-x-auto rounded-2xl border border-gray-100">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-[#F7F8FA] text-xs tracking-wider text-gray-500 uppercase">
            <tr>
              <th className="px-4 py-3">Tytuł</th>
              <th className="px-4 py-3">Użytkownik</th>
              <th className="px-4 py-3">Sala</th>
              <th className="px-4 py-3">Termin</th>
              <th className="px-4 py-3 text-right">Akcje</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {data?.reservations.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3 font-bold text-gray-900">
                  {item.title}
                </td>
                <td className="px-4 py-3">
                  <p className="font-medium">{item.userName}</p>
                  <p className="text-xs text-gray-500">{item.userEmail}</p>
                </td>
                <td className="px-4 py-3">
                  {item.roomSignature}
                  <span className="text-gray-500"> · {item.roomName}</span>
                </td>
                <td className="px-4 py-3 whitespace-nowrap">
                  {formatDateLabel(item.date)}, {item.start} - {item.end}
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      aria-label={`Edytuj: ${item.title}`}
                      title="Edytuj"
                      onClick={() => setEditing(item)}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F7F8FA] text-gray-600 hover:text-[#0F5C4E]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Anuluj rezerwację: ${item.title}`}
                      title="Anuluj rezerwację"
                      onClick={() => setDeleting(item)}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-red-600 hover:bg-red-100"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {data && data.reservations.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center font-bold text-gray-500"
                >
                  Brak rezerwacji dla wybranych filtrów.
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

      {editing && (
        <ReservationEditModal
          reservation={editing}
          rooms={rooms}
          onClose={() => setEditing(null)}
          onSaved={reload}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Anulować rezerwację?"
          message={`„${deleting.title}” (${deleting.roomSignature}, ${formatDateLabel(deleting.date)} ${deleting.start}-${deleting.end}) użytkownika ${deleting.userEmail} zostanie usunięta.`}
          confirmLabel="Anuluj rezerwację"
          isBusy={isBusy}
          onConfirm={() => void handleDelete()}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}
