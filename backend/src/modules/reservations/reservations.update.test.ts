import { describe, expect, it } from "vitest";
import { createTestDb } from "../../test/testDb.js";
import {
  createReservation,
  updateReservation,
} from "./reservations.service.js";

const at = (hhmm: string): string => `2026-10-28T${hhmm}:00.000Z`;
const USER = { userId: "u1", role: "LECTURER" as const };

function seed(db: ReturnType<typeof createTestDb>) {
  const created = createReservation(db, {
    userId: "u1",
    roomId: "room-a",
    startTime: at("10:00"),
    endTime: at("11:00"),
    title: "Stary",
  });
  if (typeof created !== "object") throw new Error(created);
  return created;
}

describe("updateReservation", () => {
  it("zmienia termin i salę, zachowując tytuł", () => {
    // Arrange
    const db = createTestDb();
    const row = seed(db);

    // Act
    const result = updateReservation(
      db,
      row.id,
      { roomId: "room-b", startTime: at("12:00"), endTime: at("13:00") },
      USER,
    );

    // Assert
    expect(result).toMatchObject({
      roomId: "room-b",
      startTime: at("12:00"),
      title: "Stary",
    });
  });

  it("pozwala przesunąć rezerwację na nakładający się własny przedział", () => {
    // Arrange
    const db = createTestDb();
    const row = seed(db);

    // Act
    const result = updateReservation(
      db,
      row.id,
      { roomId: "room-a", startTime: at("10:30"), endTime: at("11:30") },
      USER,
    );

    // Assert
    expect(typeof result).toBe("object");
  });

  it("przy kolizji zwraca SLOT_TAKEN i nie zmienia rezerwacji", () => {
    // Arrange
    const db = createTestDb();
    const row = seed(db);
    createReservation(db, {
      userId: "u2",
      roomId: "room-b",
      startTime: at("12:00"),
      endTime: at("13:00"),
      title: "Cudza",
    });

    // Act
    const collision = updateReservation(
      db,
      row.id,
      { roomId: "room-b", startTime: at("12:30"), endTime: at("13:30") },
      USER,
    );
    const original = updateReservation(
      db,
      row.id,
      { roomId: "room-a", startTime: at("10:00"), endTime: at("11:00") },
      USER,
    );

    // Assert
    expect(collision).toBe("SLOT_TAKEN");
    expect(typeof original).toBe("object");
  });

  it("sprawdza istnienie, uprawnienia i dostępność sali", () => {
    // Arrange
    const db = createTestDb();
    const row = seed(db);
    const input = { roomId: "room-b", startTime: at("12:00"), endTime: at("13:00") };

    // Act
    const missing = updateReservation(db, "nope", input, USER);
    const forbidden = updateReservation(db, row.id, input, {
      userId: "u2",
      role: "LECTURER",
    });
    const byAdmin = updateReservation(db, row.id, input, {
      userId: "admin",
      role: "ADMIN",
    });
    const placeholder = updateReservation(
      db,
      row.id,
      { ...input, roomId: "room-p" },
      USER,
    );
    const unknownRoom = updateReservation(
      db,
      row.id,
      { ...input, roomId: "x" },
      USER,
    );

    // Assert
    expect(missing).toBe("NOT_FOUND");
    expect(forbidden).toBe("FORBIDDEN");
    expect(byAdmin).toMatchObject({ roomId: "room-b" });
    expect(placeholder).toBe("ROOM_NOT_BOOKABLE");
    expect(unknownRoom).toBe("ROOM_NOT_FOUND");
  });
});
