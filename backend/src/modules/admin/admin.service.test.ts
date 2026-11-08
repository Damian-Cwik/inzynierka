import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import type { AppDatabase } from "../../db/index.js";
import { reservations, roles, users } from "../../db/schema.js";
import { createTestDb } from "../../test/testDb.js";
import { createReservation } from "../reservations/reservations.service.js";
import { ensureAdmin } from "./admin.seed.js";
import { adminReservationsQuerySchema } from "./admin.schema.js";
import {
  getAdminStats,
  listAdminReservations,
  listAdminRooms,
} from "./admin.service.js";

let db: AppDatabase;

const query = (input: Record<string, unknown> = {}) =>
  adminReservationsQuerySchema.parse(input);

beforeEach(() => {
  db = createTestDb();
  createReservation(db, {
    userId: "u1",
    roomId: "room-a",
    startTime: "2030-01-10T09:00:00.000Z",
    endTime: "2030-01-10T10:00:00.000Z",
    title: "Wykład Algebra",
  });
  createReservation(db, {
    userId: "u2",
    roomId: "room-b",
    startTime: "2030-01-12T09:00:00.000Z",
    endTime: "2030-01-12T10:00:00.000Z",
    title: "Laboratorium",
  });
});

describe("listAdminReservations", () => {
  it("zwraca rezerwacje wszystkich użytkowników, najnowsze pierwsze", () => {
    const result = listAdminReservations(db, query());
    expect(result.total).toBe(2);
    expect(result.reservations.map((r) => r.userId)).toEqual(["u2", "u1"]);
    expect(result.reservations[1]).toMatchObject({
      userName: "Ala",
      roomSignature: "C101",
      date: "2030-01-10",
      start: "10:00",
      end: "11:00",
    });
  });

  it("filtruje po użytkowniku, sali, tytule i zakresie dat", () => {
    expect(
      listAdminReservations(db, query({ userId: "u1" })).reservations,
    ).toHaveLength(1);
    expect(
      listAdminReservations(db, query({ roomId: "room-b" })).reservations[0]
        ?.userId,
    ).toBe("u2");
    expect(
      listAdminReservations(db, query({ q: "algebra" })).reservations,
    ).toHaveLength(1);
    expect(
      listAdminReservations(db, query({ from: "2030-01-11" })).reservations,
    ).toHaveLength(1);
    expect(
      listAdminReservations(db, query({ to: "2030-01-10" })).reservations,
    ).toHaveLength(1);
    expect(
      listAdminReservations(db, query({ q: "%" })).reservations,
    ).toHaveLength(0);
  });

  it("stronicuje wyniki", () => {
    const page = listAdminReservations(db, query({ limit: 1, offset: 1 }));
    expect(page.total).toBe(2);
    expect(page.reservations).toHaveLength(1);
  });
});

describe("listAdminRooms / getAdminStats", () => {
  it("pomija sale-placeholdery", () => {
    expect(listAdminRooms(db).map((r) => r.signature)).toEqual([
      "C101",
      "C102",
    ]);
  });

  it("liczy użytkowników, adminów i rezerwacje", () => {
    expect(getAdminStats(db, new Date("2030-01-11T00:00:00.000Z"))).toMatchObject(
      {
        usersTotal: 3,
        adminsTotal: 1,
        reservationsTotal: 2,
        upcomingReservations: 1,
      },
    );
  });
});

describe("getAdminStats: widgety przeglądu", () => {
  const now = new Date("2030-01-10T09:30:00.000Z");

  it("zwraca 14 dni z zerami i liczbą rezerwacji na dzień", () => {
    const { reservationsByDay } = getAdminStats(db, now);
    expect(reservationsByDay).toHaveLength(14);
    expect(reservationsByDay[0]?.date).toBe("2030-01-03");
    expect(reservationsByDay[13]?.date).toBe("2030-01-16");
    const counts = Object.fromEntries(
      reservationsByDay.map((d) => [d.date, d.count]),
    );
    expect(counts["2030-01-10"]).toBe(1);
    expect(counts["2030-01-12"]).toBe(1);
    expect(counts["2030-01-11"]).toBe(0);
  });

  it("liczy dzisiejsze i trwające teraz rezerwacje", () => {
    const { today } = getAdminStats(db, now);
    expect(today.date).toBe("2030-01-10");
    expect(today.reservationsCount).toBe(1);
    expect(today.roomsOccupiedNow).toBe(1);
    expect(today.upcoming.map((r) => r.roomSignature)).toEqual(["C101"]);

    const later = getAdminStats(db, new Date("2030-01-10T12:00:00.000Z"));
    expect(later.today.roomsOccupiedNow).toBe(0);
    expect(later.today.upcoming).toHaveLength(0);
  });

  it("zwraca najnowszych użytkowników i rezerwacje", async () => {
    await db
      .update(users)
      .set({ createdAt: "2020-01-01T00:00:00.000Z" })
      .where(eq(users.id, "u1"));
    await db
      .update(reservations)
      .set({ createdAt: "2020-01-01T00:00:00.000Z" })
      .where(eq(reservations.title, "Wykład Algebra"));

    const stats = getAdminStats(db, now);
    expect(stats.recentUsers).toHaveLength(3);
    expect(stats.recentUsers.at(-1)?.id).toBe("u1");
    expect(stats.recentReservations.map((r) => r.title)).toEqual([
      "Laboratorium",
      "Wykład Algebra",
    ]);
  });
});

describe("ensureAdmin", () => {
  const input = {
    name: "Szef",
    email: "szef@test.pl",
    password: "tajnehaslo123",
  };

  it("tworzy admina, a kolejne uruchomienie niczego nie zmienia", async () => {
    expect(await ensureAdmin(db, input)).toBe("CREATED");
    const [first] = await db
      .select()
      .from(users)
      .where(eq(users.email, input.email));
    expect(first?.password).not.toBe(input.password);

    expect(await ensureAdmin(db, { ...input, password: "innehaslo123" })).toBe(
      "EXISTS",
    );
    const [second] = await db
      .select()
      .from(users)
      .where(eq(users.email, input.email));
    expect(second?.password).toBe(first?.password);
  });

  it("z resetPassword podnosi istniejące konto do ADMIN", async () => {
    const result = await ensureAdmin(db, {
      ...input,
      email: "ala@test.pl",
      resetPassword: true,
    });
    expect(result).toBe("UPDATED");

    const [row] = await db
      .select({ role: roles.name })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.email, "ala@test.pl"));
    expect(row?.role).toBe("ADMIN");
  });
});
