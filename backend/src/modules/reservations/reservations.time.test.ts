import { describe, expect, it } from "vitest";
import { listDatesInRange, resolveReservationTime } from "./reservations.time.js";

const NOW = new Date("2026-10-21T10:00:00.000Z");

const resolve = (
  date: string,
  start: string,
  end: string,
  role: "STUDENT" | "LECTURER" | "ADMIN" = "LECTURER",
) => resolveReservationTime({ date, start, end }, NOW, role);

describe("resolveReservationTime", () => {
  it("akceptuje poprawny przedział i zwraca ISO UTC", () => {
    // Arrange
    const [date, start, end] = ["2026-10-21", "14:00", "14:45"] as const;

    // Act
    const result = resolve(date, start, end);

    // Assert
    expect(result).toEqual({
      ok: true,
      startTime: "2026-10-21T12:00:00.000Z",
      endTime: "2026-10-21T12:45:00.000Z",
    });
  });

  it("akceptuje koniec doby 23:59 (= północ następnego dnia)", () => {
    // Arrange
    const [date, start, end] = ["2026-10-22", "20:00", "23:59"] as const;

    // Act
    const result = resolve(date, start, end);

    // Assert
    expect(result).toEqual({
      ok: true,
      startTime: "2026-10-22T18:00:00.000Z",
      endTime: "2026-10-22T22:00:00.000Z",
    });
  });

  it("akceptuje przedział dłuższy niż 4 h, także cały dzień 00:00 - 23:59", () => {
    // Arrange
    const [date, start, end] = ["2026-10-22", "00:00", "23:59"] as const;

    // Act
    const result = resolve(date, start, end);

    // Assert
    expect(result).toEqual({
      ok: true,
      startTime: "2026-10-21T22:00:00.000Z",
      endTime: "2026-10-22T22:00:00.000Z",
    });
  });

  it("akceptuje rezerwację od 00:00", () => {
    // Arrange
    const [date, start, end] = ["2026-10-22", "00:00", "02:00"] as const;

    // Act
    const result = resolve(date, start, end);

    // Assert
    expect(result).toEqual({
      ok: true,
      startTime: "2026-10-21T22:00:00.000Z",
      endTime: "2026-10-22T00:00:00.000Z",
    });
  });

  it("odrzuca start o 23:59 (poza siatką 15 min)", () => {
    // Arrange
    const [date, start, end] = ["2026-10-22", "23:59", "23:59"] as const;

    // Act
    const result = resolve(date, start, end);

    // Assert
    expect(result.ok).toBe(false);
  });

  it("odrzuca godziny spoza siatki 15 min", () => {
    // Arrange
    const date = "2026-10-22";

    // Act
    const badStart = resolve(date, "10:10", "11:00");
    const badEnd = resolve(date, "10:00", "23:55");

    // Assert
    expect(badStart.ok).toBe(false);
    expect(badEnd.ok).toBe(false);
  });

  it("pilnuje minimalnej długości (15 min), bez limitu maksymalnego", () => {
    // Arrange
    const date = "2026-10-22";

    // Act
    const zeroLength = resolve(date, "10:00", "10:00");
    const quarter = resolve(date, "10:00", "10:15");
    const fourHours = resolve(date, "09:00", "13:00");
    const longer = resolve(date, "09:00", "13:15");

    // Assert
    expect(zeroLength.ok).toBe(false);
    expect(quarter.ok).toBe(true);
    expect(fourHours.ok).toBe(true);
    expect(longer.ok).toBe(true);
  });

  it("odrzuca przeszłość", () => {
    // Arrange
    const [date, start, end] = ["2026-10-21", "09:00", "10:00"] as const;

    // Act
    const result = resolve(date, start, end);

    // Assert
    expect(result.ok).toBe(false);
  });

  it("wykładowca: horyzont to 6 miesięcy od teraz", () => {
    // Arrange
    const [start, end] = ["10:00", "11:00"] as const;

    // Act
    const withinLimit = resolve("2027-04-20", start, end);
    const tooFar = resolve("2027-04-22", start, end);

    // Assert
    expect(withinLimit.ok).toBe(true);
    expect(tooFar.ok).toBe(false);
    expect(tooFar.ok === false && tooFar.reason).toContain("6 miesięcy");
  });

  it("admin: brak limitu horyzontu", () => {
    // Arrange
    const [date, start, end] = ["2028-06-01", "10:00", "11:00"] as const;

    // Act
    const result = resolve(date, start, end, "ADMIN");

    // Assert
    expect(result.ok).toBe(true);
  });

  it("odrzuca nieistniejącą datę", () => {
    // Arrange
    const [date, start, end] = ["2026-11-31", "10:00", "11:00"] as const;

    // Act
    const result = resolve(date, start, end);

    // Assert
    expect(result.ok).toBe(false);
  });
});

describe("listDatesInRange", () => {
  it("zwraca wszystkie dni włącznie z końcem", () => {
    // Arrange
    const [from, to] = ["2026-10-30", "2026-11-02"] as const;

    // Act
    const dates = listDatesInRange(from, to);

    // Assert
    expect(dates).toEqual([
      "2026-10-30",
      "2026-10-31",
      "2026-11-01",
      "2026-11-02",
    ]);
  });

  it("dla jednego dnia zwraca jeden element", () => {
    // Arrange
    const day = "2026-10-30";

    // Act
    const dates = listDatesInRange(day, day);

    // Assert
    expect(dates).toEqual(["2026-10-30"]);
  });

  it("odrzuca odwrócony zakres i niepoprawne daty", () => {
    // Arrange
    const reversed = ["2026-10-31", "2026-10-30"] as const;
    const invalid = ["2026-11-31", "2026-11-31"] as const;

    // Act
    const reversedResult = listDatesInRange(...reversed);
    const invalidResult = listDatesInRange(...invalid);

    // Assert
    expect(reversedResult).toBeNull();
    expect(invalidResult).toBeNull();
  });
});
