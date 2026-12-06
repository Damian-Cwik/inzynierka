import { describe, expect, it } from "vitest";
import { campusNow, utcToWall, wallToUtc } from "../campusTime";

describe("wallToUtc", () => {
  it("przed zmianą czasu (24.10.2026) obowiązuje +02:00", () => {
    // Arrange
    const [date, time] = ["2026-10-24", "08:00"] as const;

    // Act
    const iso = wallToUtc(date, time);

    // Assert
    expect(iso).toBe("2026-10-24T06:00:00.000Z");
  });

  it("po zmianie czasu (25.10.2026) obowiązuje +01:00", () => {
    // Arrange
    const morning = ["2026-10-26", "08:00"] as const;
    const evening = ["2026-10-28", "18:00"] as const;

    // Act
    const morningIso = wallToUtc(...morning);
    const eveningIso = wallToUtc(...evening);

    // Assert
    expect(morningIso).toBe("2026-10-26T07:00:00.000Z");
    expect(eveningIso).toBe("2026-10-28T17:00:00.000Z");
  });

  it("przejście wiosenne: 27.03.2027 (+01:00) vs 29.03.2027 (+02:00)", () => {
    // Arrange
    const beforeChange = ["2027-03-27", "08:00"] as const;
    const afterChange = ["2027-03-29", "08:00"] as const;

    // Act
    const beforeIso = wallToUtc(...beforeChange);
    const afterIso = wallToUtc(...afterChange);

    // Assert
    expect(beforeIso).toBe("2027-03-27T07:00:00.000Z");
    expect(afterIso).toBe("2027-03-29T06:00:00.000Z");
  });

  it("odrzuca niepoprawne wejście", () => {
    // Arrange
    const invalidDate = ["2026-02-31", "08:00"] as const;
    const invalidTime = ["2026-10-21", "25:00"] as const;
    const invalidFormat = ["21-10-2026", "08:00"] as const;

    // Act
    const results = [invalidDate, invalidTime, invalidFormat].map(
      ([date, time]) => wallToUtc(date, time),
    );

    // Assert
    expect(results).toEqual([null, null, null]);
  });

  it("round-trip wallToUtc -> utcToWall", () => {
    // Arrange
    const dates = ["2026-10-24", "2026-10-26", "2027-03-27", "2027-03-29"];

    // Act
    const walls = dates.map((date) => {
      const iso = wallToUtc(date, "14:45");
      return iso === null ? null : utcToWall(iso);
    });

    // Assert
    expect(walls).toEqual(
      dates.map((date) => ({ date, time: "14:45", minutes: 14 * 60 + 45 })),
    );
  });
});

describe("utcToWall / campusNow", () => {
  it("północ czasu kampusu to 00:00, a nie 24:00", () => {
    // Arrange
    const iso = "2026-10-26T23:00:00.000Z";

    // Act
    const wall = utcToWall(iso);

    // Assert
    expect(wall).toEqual({ date: "2026-10-27", time: "00:00", minutes: 0 });
  });

  it("campusNow liczy w Warszawie niezależnie od strefy maszyny", () => {
    // Arrange
    const instant = new Date("2026-07-01T22:30:00.000Z");

    // Act
    const now = campusNow(instant);

    // Assert
    expect(now.date).toBe("2026-07-02");
    expect(now.time).toBe("00:30");
  });
});
