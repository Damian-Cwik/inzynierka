import * as z from "zod";
import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/apiErrors";
import type {
  AiQueryPayload,
  AiQueryResponse,
  CreateBookingPayload,
  CreateBookingResponse,
  CreateSeriesPayload,
  MyReservation,
  UpdateBookingPayload,
} from "@/types/dashboard";

const createResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    bookings: z.array(
      z.object({
        id: z.string(),
        date: z.string(),
        start: z.string(),
        end: z.string(),
        title: z.string(),
      }),
    ),
  }),
});

const mineResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    reservations: z.array(
      z.object({
        id: z.string(),
        roomId: z.string(),
        roomSignature: z.string(),
        roomName: z.string(),
        date: z.string(),
        start: z.string(),
        end: z.string(),
        title: z.string(),
      }),
    ),
  }),
});

const allRoomsResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    rooms: z.array(
      z.object({
        id: z.string(),
        signature: z.string(),
        name: z.string(),
      }),
    ),
  }),
});

export type BookableRoom = z.infer<
  typeof allRoomsResponseSchema
>["data"]["rooms"][number];

/** Wszystkie rezerwowalne sale (do wyboru sali przy edycji rezerwacji). */
export async function getAllRooms(): Promise<BookableRoom[]> {
  try {
    const response = await api.get<unknown>("/rooms/all");
    return allRoomsResponseSchema.parse(response.data).data.rooms;
  } catch (error: unknown) {
    throw new Error(getApiErrorMessage(error));
  }
}

/**
 * Zapisuje rezerwację w bazie. Rozwiązuje się dopiero po twardym potwierdzeniu
 * zapisu przez backend; w przeciwnym razie rzuca błąd, a stan UI pozostaje bez zmian.
 */
export async function createBooking(
  payload: CreateBookingPayload,
): Promise<CreateBookingResponse> {
  try {
    const response = await api.post<unknown>("/reservations", payload);
    return createResponseSchema.parse(response.data).data;
  } catch (error: unknown) {
    throw new Error(getApiErrorMessage(error));
  }
}

export async function getMyReservations(): Promise<MyReservation[]> {
  try {
    const response = await api.get<unknown>("/reservations/mine");
    return mineResponseSchema.parse(response.data).data.reservations;
  } catch (error: unknown) {
    throw new Error(getApiErrorMessage(error));
  }
}

export async function cancelReservation(id: string): Promise<void> {
  try {
    await api.delete(`/reservations/${id}`);
  } catch (error: unknown) {
    throw new Error(getApiErrorMessage(error));
  }
}

const timeString = z.string().regex(/^\d{2}:\d{2}$/);
const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const actionCardSchema = z.object({
  kind: z.enum(["create", "modify", "create_series"]),
  roomId: z.string(),
  roomSignature: z.string(),
  roomName: z.string(),
  roomType: z.string(),
  buildingCode: z.enum(["C", "D"]),
  floor: z.number(),
  date: dateString,
  start: timeString,
  end: timeString,
  reason: z.string(),
  reservationId: z.string().optional(),
  title: z.string().optional(),
  slots: z
    .array(z.object({ date: dateString, start: timeString, end: timeString }))
    .optional(),
  previous: z
    .object({
      roomSignature: z.string(),
      roomName: z.string(),
      date: dateString,
      start: timeString,
      end: timeString,
    })
    .optional(),
});

const aiResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    text: z.string(),
    actionCards: z.array(actionCardSchema),
  }),
});

export async function sendAiQuery(
  payload: AiQueryPayload,
): Promise<AiQueryResponse> {
  try {
    const response = await api.post<unknown>("/assistant/query", payload);
    return aiResponseSchema.parse(response.data).data;
  } catch (error: unknown) {
    throw new Error(getApiErrorMessage(error));
  }
}

/** Zmiana sali/terminu istniejącej rezerwacji (atomowo, z kontrolą kolizji). */
export async function updateBooking(
  id: string,
  payload: UpdateBookingPayload,
): Promise<void> {
  try {
    await api.patch(`/reservations/${id}`, payload);
  } catch (error: unknown) {
    throw new Error(getApiErrorMessage(error));
  }
}

/** Seria terminów w jednej sali (różne godziny w różne dni), zapisywana atomowo. */
export async function createBookingSeries(
  payload: CreateSeriesPayload,
): Promise<CreateBookingResponse> {
  try {
    const response = await api.post<unknown>("/reservations/series", payload);
    return createResponseSchema.parse(response.data).data;
  } catch (error: unknown) {
    throw new Error(getApiErrorMessage(error));
  }
}
