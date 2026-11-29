import axios from "axios";
import { apiErrorResponseSchema } from "../types/auth";

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const parsed = apiErrorResponseSchema.safeParse(error.response?.data);
    if (parsed.success) {
      return parsed.data.error;
    }
    if (error.response?.status === 400) return "Niepoprawne dane";
  }
  // Warstwa serwisów opakowuje błędy w Error z gotowym komunikatem.
  if (error instanceof Error && error.message) return error.message;
  return "Coś poszło nie tak";
}
