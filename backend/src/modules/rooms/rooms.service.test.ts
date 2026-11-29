import { beforeEach, describe, expect, it } from "vitest";
import type { AppDatabase } from "../../db/index.js";
import { createTestDb } from "../../test/testDb.js";
import { listBookableRooms } from "./rooms.service.js";

let db: AppDatabase;

beforeEach(() => {
  db = createTestDb();
});

describe("listBookableRooms", () => {
  it("zwraca sale rezerwowalne posortowane po sygnaturze, bez placeholderów", () => {
    const result = listBookableRooms(db);
    expect(result.map((r) => r.signature)).toEqual(["C101", "C102"]);
    expect(result[0]).toEqual({
      id: expect.any(String),
      signature: "C101",
      name: expect.any(String),
    });
  });
});
