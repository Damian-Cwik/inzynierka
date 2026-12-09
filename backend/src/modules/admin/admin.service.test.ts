import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import type { AppDatabase } from "../../db/index.js";
import { reservations, roles, users } from "../../db/schema.js";
import { createTestDb } from "../../test/testDb.js";
import { createReservation } from "../reservations/reservations.service.js";
import { ensureAdmin } from "./admin.seed.js";
import {
  adminReservationsQuerySchema,
  updateRoomSchema,
} from "./admin.schema.js";
import {
  getAdminStats,
  listAdminReservations,
  listAdminRooms,
  listManagedRooms,
  updateRoom,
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
    // Arrange
    const params = query();

    // Act
    const result = listAdminReservations(db, params);

    // Assert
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
    // Arrange
    const byUser = query({ userId: "u1" });
    const byRoom = query({ roomId: "room-b" });
    const byTitle = query({ q: "algebra" });
    const fromDate = query({ from: "2030-01-11" });
    const toDate = query({ to: "2030-01-10" });
    const wildcard = query({ q: "%" });

    // Act
    const userResult = listAdminReservations(db, byUser).reservations;
    const roomResult = listAdminReservations(db, byRoom).reservations;
    const titleResult = listAdminReservations(db, byTitle).reservations;
    const fromResult = listAdminReservations(db, fromDate).reservations;
    const toResult = listAdminReservations(db, toDate).reservations;
    const wildcardResult = listAdminReservations(db, wildcard).reservations;

    // Assert
    expect(userResult).toHaveLength(1);
    expect(roomResult[0]?.userId).toBe("u2");
    expect(titleResult).toHaveLength(1);
    expect(fromResult).toHaveLength(1);
    expect(toResult).toHaveLength(1);
    expect(wildcardResult).toHaveLength(0);
  });

  it("stronicuje wyniki", () => {
    // Arrange
    const params = query({ limit: 1, offset: 1 });

    // Act
    const page = listAdminReservations(db, params);

    // Assert
    expect(page.total).toBe(2);
    expect(page.reservations).toHaveLength(1);
  });
});

describe("listAdminRooms / getAdminStats", () => {
  it("zwraca wszystkie sale, także nieaktywne", () => {
    // Act
    const signatures = listAdminRooms(db).map((r) => r.signature);

    // Assert
    expect(signatures).toEqual(["C101", "C102", "C103"]);
  });

  it("liczy użytkowników, adminów i rezerwacje", () => {
    // Arrange
    const now = new Date("2030-01-11T00:00:00.000Z");

    // Act
    const stats = getAdminStats(db, now);

    // Assert
    expect(stats).toMatchObject({
      usersTotal: 4,
      adminsTotal: 1,
      reservationsTotal: 2,
      upcomingReservations: 1,
    });
  });
});

describe("getAdminStats: widgety przeglądu", () => {
  const now = new Date("2030-01-10T09:30:00.000Z");

  it("zwraca 14 dni z zerami i liczbą rezerwacji na dzień", () => {
    // Act
    const { reservationsByDay } = getAdminStats(db, now);
    const counts = Object.fromEntries(
      reservationsByDay.map((d) => [d.date, d.count]),
    );

    // Assert
    expect(reservationsByDay).toHaveLength(14);
    expect(reservationsByDay[0]?.date).toBe("2030-01-03");
    expect(reservationsByDay[13]?.date).toBe("2030-01-16");
    expect(counts["2030-01-10"]).toBe(1);
    expect(counts["2030-01-12"]).toBe(1);
    expect(counts["2030-01-11"]).toBe(0);
  });

  it("liczy dzisiejsze i trwające teraz rezerwacje", () => {
    // Arrange
    const laterNow = new Date("2030-01-10T12:00:00.000Z");

    // Act
    const { today } = getAdminStats(db, now);
    const later = getAdminStats(db, laterNow);

    // Assert
    expect(today.date).toBe("2030-01-10");
    expect(today.reservationsCount).toBe(1);
    expect(today.roomsOccupiedNow).toBe(1);
    expect(today.upcoming.map((r) => r.roomSignature)).toEqual(["C101"]);
    expect(later.today.roomsOccupiedNow).toBe(0);
    expect(later.today.upcoming).toHaveLength(0);
  });

  it("zwraca najnowszych użytkowników i rezerwacje", async () => {
    // Arrange
    await db
      .update(users)
      .set({ createdAt: "2020-01-01T00:00:00.000Z" })
      .where(eq(users.id, "u1"));
    await db
      .update(reservations)
      .set({ createdAt: "2020-01-01T00:00:00.000Z" })
      .where(eq(reservations.title, "Wykład Algebra"));

    // Act
    const stats = getAdminStats(db, now);

    // Assert
    expect(stats.recentUsers).toHaveLength(4);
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
    // Arrange
    const otherPassword = { ...input, password: "innehaslo123" };

    // Act
    const created = await ensureAdmin(db, input);
    const [first] = await db
      .select()
      .from(users)
      .where(eq(users.email, input.email));
    const repeated = await ensureAdmin(db, otherPassword);
    const [second] = await db
      .select()
      .from(users)
      .where(eq(users.email, input.email));

    // Assert
    expect(created).toBe("CREATED");
    expect(first?.password).not.toBe(input.password);
    expect(repeated).toBe("EXISTS");
    expect(second?.password).toBe(first?.password);
  });

  it("z resetPassword podnosi istniejące konto do ADMIN", async () => {
    // Arrange
    const existing = { ...input, email: "ala@test.pl", resetPassword: true };

    // Act
    const result = await ensureAdmin(db, existing);
    const [row] = await db
      .select({ role: roles.name })
      .from(users)
      .innerJoin(roles, eq(users.roleId, roles.id))
      .where(eq(users.email, "ala@test.pl"));

    // Assert
    expect(result).toBe("UPDATED");
    expect(row?.role).toBe("ADMIN");
  });
});

describe("listManagedRooms", () => {
  it("zwraca wszystkie sale z budynkiem, piętrem i liczbą przyszłych rezerwacji", () => {
    // Arrange
    const now = "2030-01-09T00:00:00.000Z";

    // Act
    const rooms = listManagedRooms(db, now);

    // Assert
    expect(rooms.map((r) => r.signature)).toEqual(["C101", "C102", "C103"]);
    expect(rooms[0]).toMatchObject({
      buildingCode: "C",
      floor: 1,
      isActive: true,
      futureReservations: 1,
    });
    expect(rooms[2]).toMatchObject({ isActive: false, futureReservations: 0 });
  });

  it("nie liczy zakończonych rezerwacji jako przyszłych", () => {
    // Arrange
    const now = "2030-02-01T00:00:00.000Z";

    // Act
    const rooms = listManagedRooms(db, now);

    // Assert
    expect(rooms.every((r) => r.futureReservations === 0)).toBe(true);
  });
});

describe("updateRoom", () => {
  it("zmienia nazwę, typ i aktywność sali", () => {
    // Arrange
    const input = {
      name: "Aula",
      roomType: "EXERCISE" as const,
      isActive: false,
    };

    // Act
    const result = updateRoom(db, "room-a", input);

    // Assert
    expect(result).toMatchObject({
      id: "room-a",
      name: "Aula",
      roomType: "EXERCISE",
      isActive: false,
    });
  });

  it("zmienia tylko podane pola", () => {
    // Arrange
    const input = { isActive: false };

    // Act
    const result = updateRoom(db, "room-b", input);

    // Assert
    expect(result).toMatchObject({
      name: "Sala B",
      roomType: "LAB",
      isActive: false,
    });
  });

  it("zwraca NOT_FOUND dla nieznanej sali", () => {
    // Act
    const result = updateRoom(db, "nope", { name: "X" });

    // Assert
    expect(result).toBe("NOT_FOUND");
  });
});

describe("updateRoomSchema", () => {
  it("odrzuca pusty obiekt, niepoprawny typ i pustą nazwę", () => {
    // Arrange
    const empty = {};
    const badType = { roomType: "GYM" };
    const blankName = { name: "   " };

    // Act
    const results = [empty, badType, blankName].map(
      (v) => updateRoomSchema.safeParse(v).success,
    );

    // Assert
    expect(results).toEqual([false, false, false]);
  });

  it("przycina nazwę", () => {
    // Arrange
    const input = { name: "  Sala 1  " };

    // Act
    const parsed = updateRoomSchema.parse(input);

    // Assert
    expect(parsed.name).toBe("Sala 1");
  });
});
