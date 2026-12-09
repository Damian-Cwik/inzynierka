import type { ManagedRoom } from "@/types/admin";
import { RoomEditForm } from "./RoomEditForm";
import { AdminModal } from "./ui";

interface RoomFormModalProps {
  room: ManagedRoom;
  onClose: () => void;
  onSaved: () => void;
}

export function RoomFormModal({ room, onClose, onSaved }: RoomFormModalProps) {
  return (
    <AdminModal
      title={`Edytuj salę ${room.signature}`}
      description={`Budynek ${room.buildingCode}, piętro ${room.floor}`}
      onClose={onClose}
    >
      <RoomEditForm room={room} onClose={onClose} onSaved={onSaved} />
    </AdminModal>
  );
}
