import * as z from "zod";
import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/apiErrors";
import type {
  AiQueryPayload,
  AiQueryResponse,
  CreateBookingPayload,
  CreateBookingResponse,
  MyReservation,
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

export async function sendAiQuery(
  _payload: AiQueryPayload,
): Promise<AiQueryResponse> {
  // TODO: [API ENDPOINT] POST /api/v1/assistant/query - asystent AI nie jest jeszcze podłączony
  throw new Error("Asystent AI nie jest jeszcze podłączony.");
}
