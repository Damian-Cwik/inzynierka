import { describe, expect, it } from "vitest";
import {
  bookingHorizonMonths,
  canReserve,
  maxBookingDate,
} from "../roles";

describe("roles", () => {
  it("student tylko przegląda, wykładowca i admin rezerwują", () => {
    // Arrange
    const roles = ["STUDENT", null, "LECTURER", "ADMIN"] as const;

    // Act
    const result = roles.map((role) => canReserve(role));

    // Assert
    expect(result).toEqual([false, false, true, true]);
  });

  it("wykładowca ma horyzont 6 miesięcy, admin dłuższy", () => {
    // Arrange
    const today = "2026-10-21";

    // Act
    const lecturerMonths = bookingHorizonMonths("LECTURER");
    const adminMonths = bookingHorizonMonths("ADMIN");
    const lecturerMax = maxBookingDate("LECTURER", today);
    const adminMax = maxBookingDate("ADMIN", today);

    // Assert
    expect(lecturerMonths).toBe(6);
    expect(adminMonths).toBeGreaterThan(6);
    expect(lecturerMax).toBe("2027-04-21");
    expect(adminMax).toBe("2028-10-21");
  });
});
