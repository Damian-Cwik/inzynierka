import { api } from "@/lib/api";
import { getApiErrorMessage } from "@/lib/apiErrors";
import {
  adminReservationListResponseSchema,
  adminRoomsResponseSchema,
  adminStatsResponseSchema,
} from "@/types/admin";
import type {
  AdminReservationList,
  AdminReservationsParams,
  AdminRoom,
  AdminStats,
} from "@/types/admin";

async function request<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error: unknown) {
    throw new Error(getApiErrorMessage(error));
  }
}

export function getAdminStats(): Promise<AdminStats> {
  return request(async () => {
    const response = await api.get<unknown>("/admin/stats");
    return adminStatsResponseSchema.parse(response.data).data;
  });
}

export function getAdminRooms(): Promise<AdminRoom[]> {
  return request(async () => {
    const response = await api.get<unknown>("/admin/rooms");
    return adminRoomsResponseSchema.parse(response.data).data.rooms;
  });
}

export function listAdminReservations(
  params: AdminReservationsParams = {},
): Promise<AdminReservationList> {
  return request(async () => {
    const response = await api.get<unknown>("/admin/reservations", {
      params,
    });
    return adminReservationListResponseSchema.parse(response.data).data;
  });
}
