import { describe, expect, it } from "vitest";
import { createTestDb } from "../../test/testDb.js";
import {
  createReservation,
  deleteReservation,
  listMyReservations,
} from "./reservations.service.js";

const at = (hhmm: string): string => `2026-10-28T${hhmm}:00.000Z`;

const book = (
  db: ReturnType<typeof createTestDb>,
  start: string,
  end: string,
  overrides: { roomId?: string; userId?: string } = {},
) =>
  createReservation(db, {
    userId: overrides.userId ?? "u1",
    roomId: overrides.roomId ?? "room-a",
    startTime: at(start),
    endTime: at(end),
    title: "Test",
  });

describe("createReservation - kolizje", () => {
  it("zapisuje rezerwację w wolnym terminie", () => {
    // Arrange
    const db = createTestDb();

    // Act
    const result = book(db, "10:00", "11:00");

    // Assert
    expect(typeof result).toBe("object");
  });

  it("dopuszcza styk przedziałów (koniec = początek)", () => {
    // Arrange
    const db = createTestDb();

    // Act
    const first = book(db, "10:00", "11:00");
    const after = book(db, "11:00", "12:00");
    const before = book(db, "09:00", "10:00");

    // Assert
    expect(typeof first).toBe("object");
    expect(typeof after).toBe("object");
    expect(typeof before).toBe("object");
  });

  it("odrzuca identyczny przedział", () => {
    // Arrange
    const db = createTestDb();
    book(db, "10:00", "11:00");

    // Act
    const result = book(db, "10:00", "11:00", { userId: "u2" });

    // Assert
    expect(result).toBe("SLOT_TAKEN");
  });

  it("odrzuca przedział zawarty w istniejącym", () => {
    // Arrange
    const db = createTestDb();
    book(db, "10:00", "12:00");

    // Act
    const result = book(db, "10:30", "11:00");

    // Assert
    expect(result).toBe("SLOT_TAKEN");
  });

  it("odrzuca przedział zawierający istniejący", () => {
    // Arrange
    const db = createTestDb();
    book(db, "10:30", "11:00");

    // Act
    const result = book(db, "10:00", "12:00");

    // Assert
    expect(result).toBe("SLOT_TAKEN");
  });

  it("odrzuca częściowe nakładanie z obu stron", () => {
    // Arrange
    const db = createTestDb();
    book(db, "10:00", "11:00");

    // Act
    const overlapBefore = book(db, "09:30", "10:15");
    const overlapAfter = book(db, "10:45", "11:30");

    // Assert
    expect(overlapBefore).toBe("SLOT_TAKEN");
    expect(overlapAfter).toBe("SLOT_TAKEN");
  });

  it("kolizje dotyczą tylko tej samej sali", () => {
    // Arrange
    const db = createTestDb();
    book(db, "10:00", "11:00");

    // Act
    const result = book(db, "10:00", "11:00", { roomId: "room-b" });

    // Assert
    expect(typeof result).toBe("object");
  });

  it("odrzuca nieistniejącą salę i placeholder", () => {
    // Arrange
    const db = createTestDb();

    // Act
    const missing = book(db, "10:00", "11:00", { roomId: "nope" });
    const placeholder = book(db, "10:00", "11:00", { roomId: "room-p" });

    // Assert
    expect(missing).toBe("ROOM_NOT_FOUND");
    expect(placeholder).toBe("ROOM_NOT_BOOKABLE");
  });
});

describe("deleteReservation", () => {
  const setup = () => {
    const db = createTestDb();
    const created = book(db, "10:00", "11:00");
    if (typeof created === "string") throw new Error(created);
    return { db, id: created.id };
  };

  it("właściciel może anulować", () => {
    // Arrange
    const { db, id } = setup();

    // Act
    const result = deleteReservation(db, id, { userId: "u1", role: "LECTURER" });

    // Assert
    expect(result).toBe("DELETED");
  });

  it("inny użytkownik dostaje FORBIDDEN, rezerwacja zostaje", () => {
    // Arrange
    const { db, id } = setup();

    // Act
    const result = deleteReservation(db, id, { userId: "u2", role: "LECTURER" });
    const retry = book(db, "10:00", "11:00", { userId: "u2" });

    // Assert
    expect(result).toBe("FORBIDDEN");
    expect(retry).toBe("SLOT_TAKEN");
  });

  it("ADMIN anuluje cudzą rezerwację", () => {
    // Arrange
    const { db, id } = setup();

    // Act
    const result = deleteReservation(db, id, { userId: "admin", role: "ADMIN" });

    // Assert
    expect(result).toBe("DELETED");
  });

  it("nieistniejąca rezerwacja -> NOT_FOUND", () => {
    // Arrange
    const { db } = setup();

    // Act
    const result = deleteReservation(db, "x", { userId: "u1", role: "LECTURER" });

    // Assert
    expect(result).toBe("NOT_FOUND");
  });
});

describe("listMyReservations", () => {
  it("zwraca tylko przyszłe rezerwacje użytkownika, posortowane", () => {
    // Arrange
    const db = createTestDb();
    book(db, "12:00", "13:00");
    book(db, "10:00", "11:00");
    book(db, "14:00", "15:00", { userId: "u2" });

    // Act
    const mine = listMyReservations(db, "u1", at("11:30"));

    // Assert
    expect(mine.map((r) => r.startTime)).toEqual([at("12:00")]);
    expect(mine[0]?.roomSignature).toBe("C101");
  });
});
