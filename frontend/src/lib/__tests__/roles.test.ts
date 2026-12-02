import { describe, expect, it } from "vitest";
import {
  bookingHorizonMonths,
  canReserve,
  maxBookingDate,
} from "../roles";

describe("roles", () => {
  it("student tylko przegląda, wykładowca i admin rezerwują", () => {
    expect(canReserve("STUDENT")).toBe(false);
    expect(canReserve(null)).toBe(false);
    expect(canReserve("LECTURER")).toBe(true);
    expect(canReserve("ADMIN")).toBe(true);
  });

  it("wykładowca ma horyzont 6 miesięcy, admin dłuższy", () => {
    expect(bookingHorizonMonths("LECTURER")).toBe(6);
    expect(bookingHorizonMonths("ADMIN")).toBeGreaterThan(6);
    expect(maxBookingDate("LECTURER", "2026-10-21")).toBe("2027-04-21");
    expect(maxBookingDate("ADMIN", "2026-10-21")).toBe("2028-10-21");
  });
});
