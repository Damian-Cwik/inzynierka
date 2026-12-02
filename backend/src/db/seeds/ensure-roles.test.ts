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
    const { db } = emptyDb();
    expect((await ensureRoles(db)).renamedLegacyUser).toBe(false);
    const names = (await db.select({ name: roles.name }).from(roles)).map(
      (r) => r.name,
    );
    expect(names.sort()).toEqual(["ADMIN", "LECTURER", "STUDENT"]);
  });

  it("przemianowuje USER na STUDENT zachowując id i jest idempotentny", async () => {
    const { db, sqlite } = emptyDb();
    sqlite.exec(
      "INSERT INTO roles (id, name) VALUES ('r-user', 'USER'), ('r-admin', 'ADMIN');",
    );

    expect((await ensureRoles(db)).renamedLegacyUser).toBe(true);
    const rows = await db.select().from(roles);
    expect(rows.find((r) => r.id === "r-user")?.name).toBe("STUDENT");
    expect(rows).toHaveLength(3);

    expect((await ensureRoles(db)).renamedLegacyUser).toBe(false);
    expect(await db.select().from(roles)).toHaveLength(3);
  });
});
