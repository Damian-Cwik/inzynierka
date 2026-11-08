import { describe, expect, it } from "vitest";
import { campusNow, utcToWall, wallToUtc } from "./campusTime.js";

describe("wallToUtc", () => {
  it("przed zmianą czasu (24.10.2026) obowiązuje +02:00", () => {
    expect(wallToUtc("2026-10-24", "08:00")).toBe("2026-10-24T06:00:00.000Z");
  });

  it("po zmianie czasu (25.10.2026) obowiązuje +01:00", () => {
    expect(wallToUtc("2026-10-26", "08:00")).toBe("2026-10-26T07:00:00.000Z");
    expect(wallToUtc("2026-10-28", "18:00")).toBe("2026-10-28T17:00:00.000Z");
  });

  it("przejście wiosenne: 27.03.2027 (+01:00) vs 29.03.2027 (+02:00)", () => {
    expect(wallToUtc("2027-03-27", "08:00")).toBe("2027-03-27T07:00:00.000Z");
    expect(wallToUtc("2027-03-29", "08:00")).toBe("2027-03-29T06:00:00.000Z");
  });

  it("odrzuca niepoprawne wejście", () => {
    expect(wallToUtc("2026-02-31", "08:00")).toBeNull();
    expect(wallToUtc("2026-10-21", "25:00")).toBeNull();
    expect(wallToUtc("21-10-2026", "08:00")).toBeNull();
  });

  it("round-trip wallToUtc -> utcToWall", () => {
    for (const date of ["2026-10-24", "2026-10-26", "2027-03-27", "2027-03-29"]) {
      const iso = wallToUtc(date, "14:45");
      expect(iso).not.toBeNull();
      expect(utcToWall(iso as string)).toEqual({
        date,
        time: "14:45",
        minutes: 14 * 60 + 45,
      });
    }
  });
});

describe("utcToWall / campusNow", () => {
  it("północ czasu kampusu to 00:00, a nie 24:00", () => {
    // 2026-10-26T23:00:00Z = 2026-10-27 00:00 w Warszawie (+01:00)
    expect(utcToWall("2026-10-26T23:00:00.000Z")).toEqual({
      date: "2026-10-27",
      time: "00:00",
      minutes: 0,
    });
  });

  it("campusNow liczy w Warszawie niezależnie od strefy maszyny", () => {
    const now = campusNow(new Date("2026-07-01T22:30:00.000Z"));
    expect(now.date).toBe("2026-07-02");
    expect(now.time).toBe("00:30");
  });
});
