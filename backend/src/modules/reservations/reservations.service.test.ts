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
    const db = createTestDb();
    const result = book(db, "10:00", "11:00");
    expect(typeof result).toBe("object");
  });

  it("dopuszcza styk przedziałów (koniec = początek)", () => {
    const db = createTestDb();
    expect(typeof book(db, "10:00", "11:00")).toBe("object");
    expect(typeof book(db, "11:00", "12:00")).toBe("object");
    expect(typeof book(db, "09:00", "10:00")).toBe("object");
  });

  it("odrzuca identyczny przedział", () => {
    const db = createTestDb();
    book(db, "10:00", "11:00");
    expect(book(db, "10:00", "11:00", { userId: "u2" })).toBe("SLOT_TAKEN");
  });

  it("odrzuca przedział zawarty w istniejącym", () => {
    const db = createTestDb();
    book(db, "10:00", "12:00");
    expect(book(db, "10:30", "11:00")).toBe("SLOT_TAKEN");
  });

  it("odrzuca przedział zawierający istniejący", () => {
    const db = createTestDb();
    book(db, "10:30", "11:00");
    expect(book(db, "10:00", "12:00")).toBe("SLOT_TAKEN");
  });

  it("odrzuca częściowe nakładanie z obu stron", () => {
    const db = createTestDb();
    book(db, "10:00", "11:00");
    expect(book(db, "09:30", "10:15")).toBe("SLOT_TAKEN");
    expect(book(db, "10:45", "11:30")).toBe("SLOT_TAKEN");
  });

  it("kolizje dotyczą tylko tej samej sali", () => {
    const db = createTestDb();
    book(db, "10:00", "11:00");
    expect(typeof book(db, "10:00", "11:00", { roomId: "room-b" })).toBe(
      "object",
    );
  });

  it("odrzuca nieistniejącą salę i placeholder", () => {
    const db = createTestDb();
    expect(book(db, "10:00", "11:00", { roomId: "nope" })).toBe(
      "ROOM_NOT_FOUND",
    );
    expect(book(db, "10:00", "11:00", { roomId: "room-p" })).toBe(
      "ROOM_NOT_BOOKABLE",
    );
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
    const { db, id } = setup();
    expect(deleteReservation(db, id, { userId: "u1", role: "LECTURER" })).toBe(
      "DELETED",
    );
  });

  it("inny użytkownik dostaje FORBIDDEN, rezerwacja zostaje", () => {
    const { db, id } = setup();
    expect(deleteReservation(db, id, { userId: "u2", role: "LECTURER" })).toBe(
      "FORBIDDEN",
    );
    expect(book(db, "10:00", "11:00", { userId: "u2" })).toBe("SLOT_TAKEN");
  });

  it("ADMIN anuluje cudzą rezerwację", () => {
    const { db, id } = setup();
    expect(deleteReservation(db, id, { userId: "admin", role: "ADMIN" })).toBe(
      "DELETED",
    );
  });

  it("nieistniejąca rezerwacja -> NOT_FOUND", () => {
    const { db } = setup();
    expect(deleteReservation(db, "x", { userId: "u1", role: "LECTURER" })).toBe(
      "NOT_FOUND",
    );
  });
});

describe("listMyReservations", () => {
  it("zwraca tylko przyszłe rezerwacje użytkownika, posortowane", () => {
    const db = createTestDb();
    book(db, "12:00", "13:00");
    book(db, "10:00", "11:00");
    book(db, "14:00", "15:00", { userId: "u2" });

    const mine = listMyReservations(db, "u1", at("11:30"));
    expect(mine.map((r) => r.startTime)).toEqual([at("12:00")]);
    expect(mine[0]?.roomSignature).toBe("C101");
  });
});
