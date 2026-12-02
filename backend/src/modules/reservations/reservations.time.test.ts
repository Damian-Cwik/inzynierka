import { describe, expect, it } from "vitest";
import { listDatesInRange, resolveReservationTime } from "./reservations.time.js";

// 2026-10-21 12:00 w Warszawie (+02:00)
const NOW = new Date("2026-10-21T10:00:00.000Z");

const resolve = (
  date: string,
  start: string,
  end: string,
  role: "STUDENT" | "LECTURER" | "ADMIN" = "LECTURER",
) => resolveReservationTime({ date, start, end }, NOW, role);

describe("resolveReservationTime", () => {
  it("akceptuje poprawny przedział i zwraca ISO UTC", () => {
    expect(resolve("2026-10-21", "14:00", "14:45")).toEqual({
      ok: true,
      startTime: "2026-10-21T12:00:00.000Z",
      endTime: "2026-10-21T12:45:00.000Z",
    });
  });

  it("akceptuje koniec doby 23:59 (= północ następnego dnia)", () => {
    expect(resolve("2026-10-22", "20:00", "23:59")).toEqual({
      ok: true,
      startTime: "2026-10-22T18:00:00.000Z",
      endTime: "2026-10-22T22:00:00.000Z",
    });
  });

  it("akceptuje przedział dłuższy niż 4 h, także cały dzień 00:00 - 23:59", () => {
    expect(resolve("2026-10-22", "00:00", "23:59")).toEqual({
      ok: true,
      startTime: "2026-10-21T22:00:00.000Z",
      endTime: "2026-10-22T22:00:00.000Z",
    });
  });

  it("akceptuje rezerwację od 00:00", () => {
    expect(resolve("2026-10-22", "00:00", "02:00")).toEqual({
      ok: true,
      startTime: "2026-10-21T22:00:00.000Z",
      endTime: "2026-10-22T00:00:00.000Z",
    });
  });

  it("odrzuca start o 23:59 (poza siatką 15 min)", () => {
    expect(resolve("2026-10-22", "23:59", "23:59").ok).toBe(false);
  });

  it("odrzuca godziny spoza siatki 15 min", () => {
    expect(resolve("2026-10-22", "10:10", "11:00").ok).toBe(false);
    expect(resolve("2026-10-22", "10:00", "23:55").ok).toBe(false);
  });

  it("pilnuje minimalnej długości (15 min), bez limitu maksymalnego", () => {
    expect(resolve("2026-10-22", "10:00", "10:00").ok).toBe(false);
    expect(resolve("2026-10-22", "10:00", "10:15").ok).toBe(true);
    expect(resolve("2026-10-22", "09:00", "13:00").ok).toBe(true);
    expect(resolve("2026-10-22", "09:00", "13:15").ok).toBe(true);
  });

  it("odrzuca przeszłość", () => {
    expect(resolve("2026-10-21", "09:00", "10:00").ok).toBe(false);
  });

  it("wykładowca: horyzont to 6 miesięcy od teraz", () => {
    expect(resolve("2027-04-20", "10:00", "11:00").ok).toBe(true);
    const tooFar = resolve("2027-04-22", "10:00", "11:00");
    expect(tooFar.ok).toBe(false);
    expect(tooFar.ok === false && tooFar.reason).toContain("6 miesięcy");
  });

  it("admin: brak limitu horyzontu", () => {
    expect(resolve("2028-06-01", "10:00", "11:00", "ADMIN").ok).toBe(true);
  });

  it("odrzuca nieistniejącą datę", () => {
    expect(resolve("2026-11-31", "10:00", "11:00").ok).toBe(false);
  });
});

describe("listDatesInRange", () => {
  it("zwraca wszystkie dni włącznie z końcem", () => {
    expect(listDatesInRange("2026-10-30", "2026-11-02")).toEqual([
      "2026-10-30",
      "2026-10-31",
      "2026-11-01",
      "2026-11-02",
    ]);
  });

  it("dla jednego dnia zwraca jeden element", () => {
    expect(listDatesInRange("2026-10-30", "2026-10-30")).toEqual(["2026-10-30"]);
  });

  it("odrzuca odwrócony zakres i niepoprawne daty", () => {
    expect(listDatesInRange("2026-10-31", "2026-10-30")).toBeNull();
    expect(listDatesInRange("2026-11-31", "2026-11-31")).toBeNull();
  });
});
