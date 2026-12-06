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
    // Arrange
    const app = appFor("STUDENT");

    // Act
    const book = await app.request("/book", { method: "POST" });
    const admin = await app.request("/admin");

    // Assert
    expect(book.status).toBe(403);
    expect(admin.status).toBe(403);
  });

  it("wykładowca rezerwuje, ale nie ma dostępu do admina", async () => {
    // Arrange
    const app = appFor("LECTURER");

    // Act
    const book = await app.request("/book", { method: "POST" });
    const admin = await app.request("/admin");

    // Assert
    expect(book.status).toBe(200);
    expect(admin.status).toBe(403);
  });

  it("admin ma dostęp do wszystkiego", async () => {
    // Arrange
    const app = appFor("ADMIN");

    // Act
    const book = await app.request("/book", { method: "POST" });
    const admin = await app.request("/admin");

    // Assert
    expect(book.status).toBe(200);
    expect(admin.status).toBe(200);
  });
});

describe("canManageReservations", () => {
  it("dopuszcza tylko wykładowcę i admina", () => {
    // Arrange
    const roles = ["STUDENT", "LECTURER", "ADMIN"] as const;

    // Act
    const result = roles.map((role) => canManageReservations(role));

    // Assert
    expect(result).toEqual([false, true, true]);
  });
});
