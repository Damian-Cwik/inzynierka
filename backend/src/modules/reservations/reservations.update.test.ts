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
    const db = createTestDb();
    const row = seed(db);
    const result = updateReservation(
      db,
      row.id,
      { roomId: "room-b", startTime: at("12:00"), endTime: at("13:00") },
      USER,
    );
    expect(result).toMatchObject({
      roomId: "room-b",
      startTime: at("12:00"),
      title: "Stary",
    });
  });

  it("pozwala przesunąć rezerwację na nakładający się własny przedział", () => {
    const db = createTestDb();
    const row = seed(db);
    const result = updateReservation(
      db,
      row.id,
      { roomId: "room-a", startTime: at("10:30"), endTime: at("11:30") },
      USER,
    );
    expect(typeof result).toBe("object");
  });

  it("przy kolizji zwraca SLOT_TAKEN i nie zmienia rezerwacji", () => {
    const db = createTestDb();
    const row = seed(db);
    createReservation(db, {
      userId: "u2",
      roomId: "room-b",
      startTime: at("12:00"),
      endTime: at("13:00"),
      title: "Cudza",
    });
    expect(
      updateReservation(
        db,
        row.id,
        { roomId: "room-b", startTime: at("12:30"), endTime: at("13:30") },
        USER,
      ),
    ).toBe("SLOT_TAKEN");
    const again = updateReservation(
      db,
      row.id,
      { roomId: "room-a", startTime: at("10:00"), endTime: at("11:00") },
      USER,
    );
    expect(typeof again).toBe("object");
  });

  it("sprawdza istnienie, uprawnienia i dostępność sali", () => {
    const db = createTestDb();
    const row = seed(db);
    const input = { roomId: "room-b", startTime: at("12:00"), endTime: at("13:00") };
    expect(updateReservation(db, "nope", input, USER)).toBe("NOT_FOUND");
    expect(
      updateReservation(db, row.id, input, { userId: "u2", role: "LECTURER" }),
    ).toBe("FORBIDDEN");
    expect(
      updateReservation(db, row.id, input, { userId: "admin", role: "ADMIN" }),
    ).toMatchObject({ roomId: "room-b" });
    expect(
      updateReservation(db, row.id, { ...input, roomId: "room-p" }, USER),
    ).toBe("ROOM_NOT_BOOKABLE");
    expect(
      updateReservation(db, row.id, { ...input, roomId: "x" }, USER),
    ).toBe("ROOM_NOT_FOUND");
  });
});
