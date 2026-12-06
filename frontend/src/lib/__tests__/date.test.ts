import { describe, expect, it } from "vitest";
import {
  addDays,
  formatDateRangeLabel,
  getMonthGrid,
  listDatesInRange,
  parseIsoDate,
  toIsoDate,
} from "../date";

describe("date helpers", () => {
  it("listDatesInRange zwraca wszystkie dni włącznie z końcem", () => {
    // Act
    const range = listDatesInRange("2026-10-30", "2026-11-02");
    const singleDay = listDatesInRange("2026-10-30", "2026-10-30");
    const reversed = listDatesInRange("2026-10-31", "2026-10-30");

    // Assert
    expect(range).toEqual([
      "2026-10-30",
      "2026-10-31",
      "2026-11-01",
      "2026-11-02",
    ]);
    expect(singleDay).toEqual(["2026-10-30"]);
    expect(reversed).toEqual([]);
  });

  it("formatDateRangeLabel pokazuje jeden dzień lub zakres", () => {
    // Act
    const singleLabel = formatDateRangeLabel("2026-10-30", "2026-10-30");
    const rangeLabel = formatDateRangeLabel("2026-10-30", "2026-11-02");

    // Assert
    expect(singleLabel).not.toContain("–");
    expect(rangeLabel).toContain("–");
  });

  it("toIsoDate i parseIsoDate są wzajemnie odwracalne", () => {
    // Arrange
    const iso = "2026-10-18";

    // Act
    const result = toIsoDate(parseIsoDate(iso));

    // Assert
    expect(result).toBe("2026-10-18");
  });

  it("addDays przechodzi przez granice miesiąca i roku", () => {
    // Act
    const nextMonth = addDays("2026-10-31", 1);
    const nextYear = addDays("2026-12-31", 1);
    const previousMonth = addDays("2026-03-01", -1);

    // Assert
    expect(nextMonth).toBe("2026-11-01");
    expect(nextYear).toBe("2027-01-01");
    expect(previousMonth).toBe("2026-02-28");
  });

  it("getMonthGrid zwraca 42 dni zaczynając od poniedziałku", () => {
    // Arrange
    const [year, month] = [2026, 9] as const;

    // Act
    const grid = getMonthGrid(year, month);

    // Assert
    expect(grid).toHaveLength(42);
    expect(grid[0]?.isoDate).toBe("2026-09-28");
    expect(grid[0]?.inMonth).toBe(false);
    expect(grid[3]?.isoDate).toBe("2026-10-01");
    expect(grid[3]?.inMonth).toBe(true);
  });
});
