export type RoomStatus = "free" | "reserved" | "busy";

export type ChatSender = "user" | "ai";

export type SidebarTab = "ai" | "details";

export type DragMode = "move" | "resize";

import type { BuildingCode } from "./campus";

export type { Room } from "./campus";

export interface Booking {
  id: string;
  /** Data rezerwacji (czas kampusu) w formacie YYYY-MM-DD */
  date: string;
  start: string;
  end: string;
  title: string;
}

export interface CreateBookingPayload {
  roomId: string;
  date: string;
  /** Data końcowa zakresu (włącznie); ta sama godzina rezerwowana każdego dnia. */
  endDate?: string;
  start: string;
  end: string;
  title: string;
}

export interface CreateBookingResponse {
  bookings: Booking[];
}

export interface MyReservation {
  id: string;
  roomId: string;
  roomSignature: string;
  roomName: string;
  date: string;
  start: string;
  end: string;
  title: string;
}

export type ActionCardKind = "create" | "modify" | "create_series";

export interface SeriesSlot {
  date: string;
  start: string;
  end: string;
}

export interface ActionCard {
  kind: ActionCardKind;
  roomId: string;
  roomSignature: string;
  roomName: string;
  /** Etykieta typu sali (np. "Laboratorium") */
  roomType: string;
  buildingCode: BuildingCode;
  floor: number;
  date: string;
  start: string;
  end: string;
  reason: string;
  /** Tylko dla kind === "modify" */
  reservationId?: string;
  /** Tylko kind === "create_series": wszystkie terminy serii */
  slots?: SeriesSlot[];
  title?: string;
  previous?: {
    roomSignature: string;
    roomName: string;
    date: string;
    start: string;
    end: string;
  };
}

export interface ChatMessage {
  id: string;
  sender: ChatSender;
  text: string;
  actionCards?: ActionCard[];
}

export interface AiQueryPayload {
  query: string;
  roomId: string | null;
  date: string;
  start: string;
  end: string;
  history?: { sender: ChatSender; text: string }[];
}

export interface AiQueryResponse {
  text: string;
  actionCards: ActionCard[];
}

export interface UpdateBookingPayload {
  roomId: string;
  date: string;
  start: string;
  end: string;
  title?: string;
}

export interface CreateSeriesPayload {
  roomId: string;
  title: string;
  slots: SeriesSlot[];
}
