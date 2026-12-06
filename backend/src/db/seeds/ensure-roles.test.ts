import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { describe, expect, it } from "vitest";
import type { AppDatabase } from "../index.js";
import { relations, roles } from "../schema.js";
import { ensureRoles } from "./ensure-roles.js";

function emptyDb(): { db: AppDatabase; sqlite: Database.Database } {
  const sqlite = new Database(":memory:");
  sqlite.exec("CREATE TABLE roles (id text PRIMARY KEY, name text NOT NULL UNIQUE);");
  const db = drizzle({ client: sqlite, relations }) as unknown as AppDatabase;
  return { db, sqlite };
}

describe("ensureRoles", () => {
  it("tworzy trzy role", async () => {
    // Arrange
    const { db } = emptyDb();

    // Act
    const result = await ensureRoles(db);
    const names = (await db.select({ name: roles.name }).from(roles)).map(
      (r) => r.name,
    );

    // Assert
    expect(result.renamedLegacyUser).toBe(false);
    expect(names.sort()).toEqual(["ADMIN", "LECTURER", "STUDENT"]);
  });

  it("przemianowuje USER na STUDENT zachowując id i jest idempotentny", async () => {
    // Arrange
    const { db, sqlite } = emptyDb();
    sqlite.exec(
      "INSERT INTO roles (id, name) VALUES ('r-user', 'USER'), ('r-admin', 'ADMIN');",
    );

    // Act
    const first = await ensureRoles(db);
    const rowsAfterFirst = await db.select().from(roles);
    const second = await ensureRoles(db);
    const rowsAfterSecond = await db.select().from(roles);

    // Assert
    expect(first.renamedLegacyUser).toBe(true);
    expect(rowsAfterFirst.find((r) => r.id === "r-user")?.name).toBe("STUDENT");
    expect(rowsAfterFirst).toHaveLength(3);
    expect(second.renamedLegacyUser).toBe(false);
    expect(rowsAfterSecond).toHaveLength(3);
  });
});
