import type { Context } from "hono";

export function serverError(c: Context, error: unknown) {
  console.error(error);
  return c.json({ success: false, error: "Wewnętrzny błąd serwera" }, 500);
}
