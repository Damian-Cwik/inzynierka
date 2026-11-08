import axios from "axios";
import { apiErrorResponseSchema } from "../types/auth";

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const parsed = apiErrorResponseSchema.safeParse(error.response?.data);
    if (parsed.success) {
      return parsed.data.error;
    }
  }
  return "Coś poszło nie tak";
}
