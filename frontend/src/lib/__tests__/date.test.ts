import { describe, expect, it } from "vitest";
import { addDays, getMonthGrid, parseIsoDate, toIsoDate } from "../date";

describe("date helpers", () => {
  it("toIsoDate i parseIsoDate są wzajemnie odwracalne", () => {
    expect(toIsoDate(parseIsoDate("2026-10-18"))).toBe("2026-10-18");
  });

  it("addDays przechodzi przez granice miesiąca i roku", () => {
    expect(addDays("2026-10-31", 1)).toBe("2026-11-01");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("getMonthGrid zwraca 42 dni zaczynając od poniedziałku", () => {
    const grid = getMonthGrid(2026, 9); // październik 2026, 1 paź = czwartek

    expect(grid).toHaveLength(42);
    expect(grid[0]?.isoDate).toBe("2026-09-28");
    expect(grid[0]?.inMonth).toBe(false);
    expect(grid[3]?.isoDate).toBe("2026-10-01");
    expect(grid[3]?.inMonth).toBe(true);
  });
});
