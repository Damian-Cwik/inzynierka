import { beforeEach, describe, expect, it } from "vitest";
import type { AppDatabase } from "../../db/index.js";
import { createTestDb } from "../../test/testDb.js";
import { listBookableRooms, listRoomsForFloor } from "./rooms.service.js";

let db: AppDatabase;

beforeEach(() => {
  db = createTestDb();
});

describe("listBookableRooms", () => {
  it("zwraca aktywne sale posortowane po sygnaturze, bez nieaktywnych", () => {
    // Act
    const result = listBookableRooms(db);

    // Assert
    expect(result.map((r) => r.signature)).toEqual(["C101", "C102"]);
    expect(result[0]).toEqual({
      id: expect.any(String),
      signature: "C101",
      name: expect.any(String),
    });
  });
});

describe("listRoomsForFloor", () => {
  const NOW = "2026-10-28T10:00:00.000Z";
  const HORIZON = "2027-04-28T10:00:00.000Z";

  const insert = (id: string, roomId: string, start: string, end: string) =>
    db.$client
      .prepare(
        "INSERT INTO reservations (id, user_id, room_id, start_time, end_time, title, created_at) VALUES (?, 'u1', ?, ?, ?, 'Test', ?)",
      )
      .run(id, roomId, start, end, NOW);

  it("zwraca puste dla nieistniejącego budynku lub piętra", () => {
    // Act
    const unknownBuilding = listRoomsForFloor(db, "Z", 1, NOW, HORIZON);
    const unknownFloor = listRoomsForFloor(db, "C", 9, NOW, HORIZON);

    // Assert
    expect(unknownBuilding).toEqual([]);
    expect(unknownFloor).toEqual([]);
  });

  it("zwraca tylko aktywne sale piętra, posortowane po svgId", () => {
    // Act
    const result = listRoomsForFloor(db, "C", 1, NOW, HORIZON);

    // Assert
    expect(result.map((r) => r.signature)).toEqual(["C101", "C102"]);
    expect(result.every((r) => r.reservations.length === 0)).toBe(true);
  });

  it("zwraca puste, gdy wszystkie sale piętra są nieaktywne", () => {
    // Arrange
    db.$client.prepare("UPDATE rooms SET is_active = 0").run();

    // Act
    const result = listRoomsForFloor(db, "C", 1, NOW, HORIZON);

    // Assert
    expect(result).toEqual([]);
  });

  it("dołącza tylko rezerwacje aktywne lub przyszłe, w obrębie horyzontu", () => {
    // Arrange
    insert("past", "room-a", "2026-10-28T07:00:00.000Z", "2026-10-28T09:00:00.000Z");
    insert("active", "room-a", "2026-10-28T09:30:00.000Z", "2026-10-28T11:00:00.000Z");
    insert("future", "room-a", "2026-11-02T08:00:00.000Z", "2026-11-02T09:00:00.000Z");
    insert("beyond", "room-a", "2027-06-01T08:00:00.000Z", "2027-06-01T09:00:00.000Z");

    // Act
    const roomA = listRoomsForFloor(db, "C", 1, NOW, HORIZON).find(
      (r) => r.id === "room-a",
    );

    // Assert
    expect(roomA?.reservations.map((r) => r.id)).toEqual(["active", "future"]);
  });

  it("rezerwacja kończąca się dokładnie teraz nie jest już aktywna", () => {
    // Arrange
    insert("ended", "room-a", "2026-10-28T09:00:00.000Z", NOW);

    // Act
    const roomA = listRoomsForFloor(db, "C", 1, NOW, HORIZON)[0];

    // Assert
    expect(roomA?.reservations).toEqual([]);
  });

  it("przypisuje rezerwacje do właściwej sali i nie zwraca roomId", () => {
    // Arrange
    insert("b1", "room-b", "2026-10-29T08:00:00.000Z", "2026-10-29T09:00:00.000Z");

    // Act
    const result = listRoomsForFloor(db, "C", 1, NOW, HORIZON);

    // Assert
    expect(result.find((r) => r.id === "room-a")?.reservations).toEqual([]);
    expect(result.find((r) => r.id === "room-b")?.reservations).toEqual([
      {
        id: "b1",
        startTime: "2026-10-29T08:00:00.000Z",
        endTime: "2026-10-29T09:00:00.000Z",
        title: "Test",
      },
    ]);
  });
});
