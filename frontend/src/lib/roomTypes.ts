import { ROOM_TYPE_VALUES } from "@/types/admin";
import type { RoomTypeValue } from "@/types/admin";

export { ROOM_TYPE_VALUES };

export const ROOM_TYPE_LABELS: Record<RoomTypeValue, string> = {
  LECTURE: "Sala wykładowa",
  LAB: "Laboratorium",
  EXERCISE: "Sala ćwiczeń",
};
