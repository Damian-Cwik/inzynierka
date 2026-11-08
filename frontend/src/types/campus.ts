import type { Booking } from "./dashboard";

export type BuildingCode = "C" | "D";

export interface Floor {
  level: number;
  label: string;
}

export interface Building {
  id: string;
  code: BuildingCode;
  name: string;
  numberOfFloors: number;
  floors: Floor[];
}

export type RoomShape =
  | { kind: "rect"; x: number; y: number; width: number; height: number }
  | { kind: "polygon"; points: string };

export interface Room {
  id: string;
  buildingId: string;
  buildingCode: BuildingCode;
  floor: number;
  signature: string;
  name: string;
  roomType: string;
  capacity: number;
  area: string;
  svgId: string;
  shape: RoomShape;
  bookings: Booking[];
  isPlaceholder: boolean;
}
