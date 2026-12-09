import { useState } from "react";
import type { FormEvent } from "react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { getApiErrorMessage } from "@/lib/apiErrors";
import { ROOM_TYPE_LABELS, ROOM_TYPE_VALUES } from "@/lib/roomTypes";
import { updateRoom } from "@/services/adminApi";
import type { ManagedRoom, RoomTypeValue } from "@/types/admin";
import {
  ConfirmDialog,
  Field,
  fieldClass,
  primaryButtonClass,
  secondaryButtonClass,
  selectClass,
} from "./ui";

interface RoomEditFormProps {
  room: ManagedRoom;
  onClose: () => void;
  onSaved: () => void;
}

export function RoomEditForm({ room, onClose, onSaved }: RoomEditFormProps) {
  const [name, setName] = useState<string>(room.name);
  const [roomType, setRoomType] = useState<RoomTypeValue>(room.roomType);
  const [isActive, setIsActive] = useState<boolean>(room.isActive);
  const [isConfirming, setIsConfirming] = useState<boolean>(false);
  const [isBusy, setIsBusy] = useState<boolean>(false);

  const isDeactivating = room.isActive && !isActive;

  const save = async (): Promise<void> => {
    setIsBusy(true);
    try {
      await updateRoom(room.id, {
        name: name !== room.name ? name : undefined,
        roomType: roomType !== room.roomType ? roomType : undefined,
        isActive: isActive !== room.isActive ? isActive : undefined,
      });
      toast.success("Zapisano zmiany");
      onSaved();
      onClose();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err));
      setIsConfirming(false);
    } finally {
      setIsBusy(false);
    }
  };

  const handleSubmit = (event: FormEvent): void => {
    event.preventDefault();
    if (isDeactivating) {
      setIsConfirming(true);
      return;
    }
    void save();
  };

  const confirmMessage =
    room.futureReservations > 0
      ? `Sala ${room.signature} zniknie z mapy i nie będzie można jej rezerwować. Istniejące przyszłe rezerwacje (${room.futureReservations}) zostaną zachowane.`
      : `Sala ${room.signature} zniknie z mapy i nie będzie można jej rezerwować.`;

  return (
    <>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Nazwa">
          <input
            className={fieldClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            required
          />
        </Field>
        <Field label="Typ">
          <select
            className={selectClass}
            value={roomType}
            onChange={(e) => setRoomType(e.target.value as RoomTypeValue)}
          >
            {ROOM_TYPE_VALUES.map((value) => (
              <option key={value} value={value}>
                {ROOM_TYPE_LABELS[value]}
              </option>
            ))}
          </select>
        </Field>
        <div className="flex items-center justify-between gap-3">
          <label
            htmlFor="room-active"
            className="text-sm font-bold text-gray-800"
          >
            Sala aktywna
            <span className="block text-xs font-medium text-gray-500">
              Widoczna na mapie i dostępna do rezerwacji
            </span>
          </label>
          <Switch
            id="room-active"
            checked={isActive}
            onCheckedChange={setIsActive}
          />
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
      {isConfirming && (
        <ConfirmDialog
          title="Wyłączyć salę?"
          message={confirmMessage}
          confirmLabel="Wyłącz"
          isBusy={isBusy}
          onConfirm={() => void save()}
          onClose={() => setIsConfirming(false)}
        />
      )}
    </>
  );
}
