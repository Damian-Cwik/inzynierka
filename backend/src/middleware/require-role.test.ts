import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import type { AppRole } from "../db/schema.js";
import { canManageReservations } from "../lib/permissions.js";
import { requireRole } from "./require-role.js";

const appFor = (role: AppRole) => {
  const app = new Hono();
  app.use("*", async (c, next) => {
    c.set("jwtPayload" as never, { sub: "u", role } as never);
    await next();
  });
  app.post("/book", requireRole("LECTURER", "ADMIN"), (c) =>
    c.json({ ok: true }),
  );
  app.get("/admin", requireRole("ADMIN"), (c) => c.json({ ok: true }));
  return app;
};

describe("requireRole", () => {
  it("student nie może zapisywać rezerwacji ani wchodzić do admina", async () => {
    const app = appFor("STUDENT");
    expect((await app.request("/book", { method: "POST" })).status).toBe(403);
    expect((await app.request("/admin")).status).toBe(403);
  });

  it("wykładowca rezerwuje, ale nie ma dostępu do admina", async () => {
    const app = appFor("LECTURER");
    expect((await app.request("/book", { method: "POST" })).status).toBe(200);
    expect((await app.request("/admin")).status).toBe(403);
  });

  it("admin ma dostęp do wszystkiego", async () => {
    const app = appFor("ADMIN");
    expect((await app.request("/book", { method: "POST" })).status).toBe(200);
    expect((await app.request("/admin")).status).toBe(200);
  });
});

describe("canManageReservations", () => {
  it("dopuszcza tylko wykładowcę i admina", () => {
    expect(canManageReservations("STUDENT")).toBe(false);
    expect(canManageReservations("LECTURER")).toBe(true);
    expect(canManageReservations("ADMIN")).toBe(true);
  });
});
