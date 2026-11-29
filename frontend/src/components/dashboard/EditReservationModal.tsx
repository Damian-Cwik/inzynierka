import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { toast } from "sonner";
import {
  AdminModal,
  Field,
  fieldClass,
  primaryButtonClass,
  secondaryButtonClass,
  selectClass,
} from "@/components/admin/ui";
import { getApiErrorMessage } from "@/lib/apiErrors";
import { getAllRooms, updateBooking } from "@/services/bookingApi";
import type { BookableRoom } from "@/services/bookingApi";
import type { MyReservation } from "@/types/dashboard";

interface EditReservationModalProps {
  reservation: MyReservation;
  onClose: () => void;
  onSaved: () => void;
}

export function EditReservationModal({
  reservation,
  onClose,
  onSaved,
}: EditReservationModalProps) {
  const [rooms, setRooms] = useState<BookableRoom[]>([]);
  const [roomId, setRoomId] = useState<string>(reservation.roomId);
  const [date, setDate] = useState<string>(reservation.date);
  const [start, setStart] = useState<string>(reservation.start);
  const [end, setEnd] = useState<string>(reservation.end);
  const [title, setTitle] = useState<string>(reservation.title);
  const [isBusy, setIsBusy] = useState<boolean>(false);

  useEffect(() => {
    let cancelled = false;
    getAllRooms()
      .then((list) => {
        if (!cancelled) setRooms(list);
      })
      .catch((err: unknown) => {
        if (!cancelled) toast.error(getApiErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Aktualna sala musi być na liście nawet zanim załaduje się odpowiedź.
  const roomOptions: BookableRoom[] = rooms.some((r) => r.id === roomId)
    ? rooms
    : [
        {
          id: reservation.roomId,
          signature: reservation.roomSignature,
          name: reservation.roomName,
        },
        ...rooms,
      ];

  const handleSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    const trimmed = title.trim();
    if (trimmed.length === 0) {
      toast.error("Podaj cel lub tytuł rezerwacji.");
      return;
    }
    setIsBusy(true);
    try {
      await updateBooking(reservation.id, {
        roomId,
        date,
        start,
        end,
        title: trimmed,
      });
      toast.success("Zapisano rezerwację");
      onSaved();
      onClose();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <AdminModal
      title="Edytuj rezerwację"
      description="Zmień salę, dzień lub godziny rezerwacji."
      onClose={onClose}
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="flex flex-col gap-4"
      >
        <Field label="Cel / Tytuł">
          <input
            className={fieldClass}
            value={title}
            maxLength={100}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </Field>
        <Field label="Sala">
          <select
            className={selectClass}
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
          >
            {roomOptions.map((room) => (
              <option key={room.id} value={room.id}>
                {room.signature} - {room.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Data">
          <input
            type="date"
            className={fieldClass}
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Od">
            <input
              type="time"
              step={900}
              className={fieldClass}
              value={start}
              onChange={(e) => setStart(e.target.value)}
              required
            />
          </Field>
          <Field label="Do">
            <input
              type="time"
              step={900}
              className={fieldClass}
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              required
            />
          </Field>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            className={secondaryButtonClass}
            onClick={onClose}
            disabled={isBusy}
          >
            Anuluj
          </button>
          <button
            type="submit"
            className={primaryButtonClass}
            disabled={isBusy}
          >
            Zapisz
          </button>
        </div>
      </form>
    </AdminModal>
  );
}
