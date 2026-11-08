import { describe, expect, it } from "vitest";
import { resolveReservationTime } from "./reservations.time.js";

// 2026-10-21 12:00 w Warszawie (+02:00)
const NOW = new Date("2026-10-21T10:00:00.000Z");

const resolve = (date: string, start: string, end: string) =>
  resolveReservationTime({ date, start, end }, NOW);

describe("resolveReservationTime", () => {
  it("akceptuje poprawny przedział i zwraca ISO UTC", () => {
    expect(resolve("2026-10-21", "14:00", "14:45")).toEqual({
      ok: true,
      startTime: "2026-10-21T12:00:00.000Z",
      endTime: "2026-10-21T12:45:00.000Z",
    });
  });

  it("odrzuca godziny poza oknem 08:00-18:00", () => {
    expect(resolve("2026-10-22", "07:45", "08:30").ok).toBe(false);
    expect(resolve("2026-10-22", "17:30", "18:15").ok).toBe(false);
  });

  it("odrzuca 02:30 (poza oknem, przed konwersją)", () => {
    expect(resolve("2026-10-22", "02:30", "03:00").ok).toBe(false);
  });

  it("odrzuca godziny spoza siatki 15 min", () => {
    expect(resolve("2026-10-22", "10:10", "11:00").ok).toBe(false);
  });

  it("pilnuje min/max długości", () => {
    expect(resolve("2026-10-22", "10:00", "10:00").ok).toBe(false);
    expect(resolve("2026-10-22", "09:00", "13:00").ok).toBe(true);
    expect(resolve("2026-10-22", "09:00", "13:15").ok).toBe(false);
  });

  it("odrzuca przeszłość", () => {
    expect(resolve("2026-10-21", "09:00", "10:00").ok).toBe(false);
  });

  it("odrzuca daty poza horyzontem 90 dni", () => {
    expect(resolve("2027-01-18", "10:00", "11:00").ok).toBe(true);
    expect(resolve("2027-02-10", "10:00", "11:00").ok).toBe(false);
  });

  it("odrzuca nieistniejącą datę", () => {
    expect(resolve("2026-11-31", "10:00", "11:00").ok).toBe(false);
  });
});
