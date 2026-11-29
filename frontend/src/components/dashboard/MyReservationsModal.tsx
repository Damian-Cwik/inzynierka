import { useCallback, useEffect, useState } from "react";
import { Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/ui";
import { EditReservationModal } from "@/components/dashboard/EditReservationModal";
import { formatDateLabel } from "@/lib/date";
import { cancelReservation, getMyReservations } from "@/services/bookingApi";
import type { MyReservation } from "@/types/dashboard";

interface MyReservationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Wywoływane po anulowaniu, żeby odświeżyć widok sal. */
  onChanged: () => void;
}

export function MyReservationsModal({
  isOpen,
  onClose,
  onChanged,
}: MyReservationsModalProps) {
  const [items, setItems] = useState<MyReservation[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editing, setEditing] = useState<MyReservation | null>(null);
  const [deleting, setDeleting] = useState<MyReservation | null>(null);

  const load = useCallback(async (): Promise<void> => {
    setIsLoading(true);
    setError(null);
    try {
      setItems(await getMyReservations());
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Nie udało się pobrać rezerwacji.",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) void load();
  }, [isOpen, load]);

  if (!isOpen) return null;

  const handleCancel = async (id: string): Promise<void> => {
    setBusyId(id);
    try {
      await cancelReservation(id);
      toast.success("Rezerwacja anulowana");
      setDeleting(null);
      onChanged();
      await load();
    } catch (err: unknown) {
      toast.error(
        err instanceof Error ? err.message : "Nie udało się anulować.",
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Moje rezerwacje"
        className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/40 p-4 backdrop-blur-sm"
      >
        <div className="flex max-h-[90dvh] w-full max-w-[460px] flex-col gap-4 overflow-hidden rounded-[2rem] bg-white p-6 shadow-[0_20px_60px_rgb(0,0,0,0.1)] sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-xl font-bold text-gray-900">
                Moje rezerwacje
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Aktywne i nadchodzące rezerwacje.
              </p>
            </div>
            <button
              type="button"
              aria-label="Zamknij"
              onClick={onClose}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F7F8FA] text-gray-400 transition-colors hover:text-gray-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto">
            {isLoading && items.length === 0 && (
              <p className="py-6 text-center text-sm font-bold text-gray-500">
                Ładowanie…
              </p>
            )}
            {error && (
              <p className="rounded-2xl bg-red-50 p-3 text-center text-sm font-bold text-red-600">
                {error}
              </p>
            )}
            {!isLoading && !error && items.length === 0 && (
              <p className="rounded-2xl bg-[#F4F9F8] p-4 text-center text-xs font-bold text-[#0F5C4E]">
                Nie masz żadnych nadchodzących rezerwacji.
              </p>
            )}
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-[#F7F8FA] p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-gray-900">
                    {item.title}
                  </p>
                  <p className="text-xs font-medium text-gray-500">
                    {item.roomSignature} · {formatDateLabel(item.date)},{" "}
                    {item.start} - {item.end}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Edytuj rezerwację: ${item.title}`}
                    disabled={busyId === item.id}
                    onClick={() => setEditing(item)}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#0F5C4E] transition-colors hover:bg-[#F4F9F8] disabled:opacity-50"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Anuluj rezerwację: ${item.title}`}
                    disabled={busyId === item.id}
                    onClick={() => setDeleting(item)}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-red-600 transition-colors hover:bg-red-100 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* Rodzeństwo listy (nie dziecko - backdrop-blur łamie position:fixed); leżą nad nią. */}
      {editing && (
        <EditReservationModal
          reservation={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            onChanged();
            void load();
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Anulować rezerwację?"
          message={`${deleting.title} · ${deleting.roomSignature} · ${formatDateLabel(deleting.date)}, ${deleting.start} - ${deleting.end}`}
          confirmLabel="Anuluj rezerwację"
          isBusy={busyId === deleting.id}
          onConfirm={() => void handleCancel(deleting.id)}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
