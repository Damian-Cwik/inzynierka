import { describe, expect, it } from "vitest";
import {
  addMonths,
  bookingHorizonLimit,
  canManageReservations,
  viewHorizonLimit,
} from "./permissions.js";

const now = new Date("2026-03-15T10:00:00.000Z");

describe("canManageReservations", () => {
  it("pozwala wykładowcy i adminowi, blokuje studenta", () => {
    // Arrange
    const roles = ["LECTURER", "ADMIN", "STUDENT"] as const;

    // Act
    const result = roles.map((role) => canManageReservations(role));

    // Assert
    expect(result).toEqual([true, true, false]);
  });
});

describe("addMonths", () => {
  it("dodaje miesiące bez mutowania daty wejściowej", () => {
    // Arrange
    const months = 6;

    // Act
    const result = addMonths(now, months);

    // Assert
    expect(result.toISOString()).toBe("2026-09-15T10:00:00.000Z");
    expect(now.toISOString()).toBe("2026-03-15T10:00:00.000Z");
  });

  it("przechodzi przez granicę roku", () => {
    // Arrange
    const date = new Date("2026-11-10T00:00:00.000Z");

    // Act
    const result = addMonths(date, 3);

    // Assert
    expect(result.toISOString()).toBe("2027-02-10T00:00:00.000Z");
  });
});

describe("bookingHorizonLimit", () => {
  it("wykładowca może rezerwować do 6 miesięcy w przód", () => {
    // Arrange
    const role = "LECTURER";

    // Act
    const limit = bookingHorizonLimit(role, now);

    // Assert
    expect(limit?.toISOString()).toBe("2026-09-15T10:00:00.000Z");
  });

  it("admin nie ma limitu", () => {
    // Arrange
    const role = "ADMIN";

    // Act
    const limit = bookingHorizonLimit(role, now);

    // Assert
    expect(limit).toBeNull();
  });
});

describe("viewHorizonLimit", () => {
  it("admin widzi 24 miesiące, pozostali 6", () => {
    // Arrange
    const roles = ["ADMIN", "LECTURER", "STUDENT"] as const;

    // Act
    const limits = roles.map((role) => viewHorizonLimit(role, now).toISOString());

    // Assert
    expect(limits).toEqual([
      "2028-03-15T10:00:00.000Z",
      "2026-09-15T10:00:00.000Z",
      "2026-09-15T10:00:00.000Z",
    ]);
  });
});
