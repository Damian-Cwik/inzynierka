import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DAY_END,
  DAY_START,
  clampDuration,
  clampStart,
  formatTime,
  getDefaultStart,
  getRoomStatus,
  getSlotStatus,
  hasOverlap,
  isPastSlot,
  parseTime,
  useTimelineBooking,
} from "@/hooks/useTimelineBooking";
import type { Booking, Room } from "@/types/dashboard";

// 21.10.2026, 15:00 czasu kampusu
const NOW = { date: "2026-10-21", minutes: 15 * 60 };
const TODAY = "2026-10-21";
const TOMORROW = "2026-10-22";

const labBookings: Booking[] = [
  { id: "b1", date: TODAY, start: "14:15", end: "17:00", title: "Blok laboratoryjny" },
];

const baseRoom: Room = {
  id: "room-c-1-slot-1",
  buildingId: "building-c",
  buildingCode: "C",
  floor: 1,
  signature: "C101/102",
  name: "Aula wykładowa",
  roomType: "Aula",
  capacity: 60,
  area: "62.40 m²",
  svgId: "slot-1",
  shape: { kind: "rect", x: 0, y: 0, width: 100, height: 100 },
  bookings: [],
  isPlaceholder: false,
};

const freeRoom: Room = baseRoom;
const labRoom: Room = {
  ...baseRoom,
  id: "room-c-1-slot-2",
  bookings: labBookings,
};

describe("parseTime / formatTime", () => {
  it("parsuje godziny na minuty", () => {
    expect(parseTime("08:00")).toBe(480);
    expect(parseTime("14:15")).toBe(855);
    expect(parseTime("18:00")).toBe(1080);
  });

  it("formatuje minuty do HH:MM z zerami wiodącymi", () => {
    expect(formatTime(480)).toBe("08:00");
    expect(formatTime(855)).toBe("14:15");
  });

  it("jest odwracalne", () => {
    expect(formatTime(parseTime("13:45"))).toBe("13:45");
  });

  it("obsługuje pełną dobę: 00:00 na starcie, 23:59 jako koniec dnia", () => {
    expect(DAY_START).toBe(0);
    expect(formatTime(DAY_START)).toBe("00:00");
    expect(parseTime("23:59")).toBe(DAY_END);
    expect(formatTime(DAY_END)).toBe("23:59");
    expect(parseTime("22:00")).toBe(22 * 60);
  });
});

describe("hasOverlap", () => {
  it("wykrywa nakładanie się przedziałów w tym samym dniu", () => {
    expect(hasOverlap(labBookings, TODAY, parseTime("14:00"), 45)).toBe(true);
    expect(hasOverlap(labBookings, TODAY, parseTime("16:30"), 60)).toBe(true);
  });

  it("nie traktuje styku przedziałów jako kolizji", () => {
    expect(hasOverlap(labBookings, TODAY, parseTime("13:15"), 60)).toBe(false);
    expect(hasOverlap(labBookings, TODAY, parseTime("17:00"), 30)).toBe(false);
  });

  it("ignoruje rezerwacje z innych dni", () => {
    expect(hasOverlap(labBookings, TOMORROW, parseTime("15:00"), 60)).toBe(
      false,
    );
  });

  it("zwraca false dla pustej listy rezerwacji", () => {
    expect(hasOverlap([], TODAY, parseTime("10:00"), 60)).toBe(false);
  });
});

describe("getRoomStatus", () => {
  it("zwraca busy, gdy trwa aktywna rezerwacja", () => {
    expect(getRoomStatus(labBookings, NOW)).toBe("busy");
  });

  it("zwraca reserved, gdy rezerwacja jest w przyszłości", () => {
    expect(
      getRoomStatus(
        [{ id: "x", date: TODAY, start: "18:00", end: "19:00", title: "x" }],
        NOW,
      ),
    ).toBe("reserved");
    expect(
      getRoomStatus(
        [{ id: "x", date: TOMORROW, start: "08:00", end: "09:00", title: "x" }],
        NOW,
      ),
    ).toBe("reserved");
  });

  it("zwraca free bez rezerwacji lub gdy wszystkie już minęły", () => {
    expect(getRoomStatus([], NOW)).toBe("free");
    expect(
      getRoomStatus(
        [{ id: "x", date: TODAY, start: "08:00", end: "09:00", title: "x" }],
        NOW,
      ),
    ).toBe("free");
  });
});

describe("getSlotStatus", () => {
  it("busy, gdy w tej chwili trwa rezerwacja (niezależnie od wybranego przedziału)", () => {
    // NOW = 15:00, rezerwacja 14:15-17:00
    expect(getSlotStatus(labBookings, [TOMORROW], parseTime("09:00"), 45, NOW)).toBe("busy");
  });

  it("reserved, gdy wybrany przedział koliduje, a sala nie jest teraz zajęta", () => {
    const later = { date: TODAY, minutes: 10 * 60 };
    expect(getSlotStatus(labBookings, [TODAY], parseTime("14:00"), 45, later)).toBe("reserved");
  });

  it("free, gdy przedział jest wolny i sala nie jest teraz zajęta", () => {
    const later = { date: TODAY, minutes: 10 * 60 };
    expect(getSlotStatus(labBookings, [TODAY], parseTime("09:00"), 45, later)).toBe("free");
    expect(getSlotStatus(labBookings, [TOMORROW], parseTime("14:30"), 45, later)).toBe("free");
  });
});

describe("clampStart / clampDuration", () => {
  it("ogranicza start do granic dnia", () => {
    expect(clampStart(0, 45)).toBe(DAY_START);
    expect(clampStart(DAY_END, 45)).toBe(DAY_END - 45);
  });

  it("ogranicza czas trwania", () => {
    expect(clampDuration(5, DAY_START)).toBe(15);
    expect(clampDuration(9999, DAY_START)).toBe(DAY_END - DAY_START);
    expect(clampDuration(120, parseTime("23:00"))).toBe(60);
  });
});

describe("useTimelineBooking", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("domyślny start to najbliższy przyszły kwadrans (czas kampusu), 45 min", () => {
    vi.useFakeTimers();
    // 12:07 w Warszawie (+02:00)
    vi.setSystemTime(new Date("2026-10-21T10:07:00.000Z"));
    const { result } = renderHook(() => useTimelineBooking(freeRoom, TODAY));
    expect(result.current.selectedStart).toBe(12 * 60 + 15);
    expect(result.current.duration).toBe(45);
    expect(result.current.isOverlapping).toBe(false);
    expect(result.current.roomStatus).toBe("free");
  });

  it("wykrywa kolizję z istniejącą rezerwacją", () => {
    const { result } = renderHook(() => useTimelineBooking(labRoom, TODAY, 14 * 60));
    expect(result.current.isOverlapping).toBe(true);
  });

  it("wykrywa kolizję w dowolnym dniu wybranego zakresu", () => {
    const { result } = renderHook(() =>
      useTimelineBooking(labRoom, TODAY, 14 * 60, 45, TOMORROW),
    );
    // Rezerwacja jest dziś, zakres obejmuje też jutro - kolizja dzisiaj.
    expect(result.current.isOverlapping).toBe(true);
  });

  it("setSlot ustawia start i czas trwania naraz, w granicach doby", () => {
    const { result } = renderHook(() => useTimelineBooking(freeRoom, TODAY));
    act(() => result.current.setSlot(16 * 60, 120));
    expect(result.current.selectedStart).toBe(16 * 60);
    expect(result.current.duration).toBe(120);

    act(() => result.current.setSlot(23 * 60, 120));
    expect(result.current.selectedStart + result.current.duration).toBeLessThanOrEqual(DAY_END);
  });

  it("nie zgłasza kolizji, gdy zakres nie obejmuje dnia z rezerwacją", () => {
    const { result } = renderHook(() =>
      useTimelineBooking(labRoom, TOMORROW, 14 * 60, 45, "2026-10-23"),
    );
    expect(result.current.isOverlapping).toBe(false);
  });

  it("zwraca brak kolizji, gdy nie wybrano sali", () => {
    const { result } = renderHook(() => useTimelineBooking(null, TODAY));
    expect(result.current.isOverlapping).toBe(false);
  });

  it("nie wychodzi poza granice dnia", () => {
    const { result } = renderHook(() => useTimelineBooking(freeRoom, TODAY));
    act(() => result.current.changeStart(-10000));
    expect(result.current.selectedStart).toBe(DAY_START);
    act(() => result.current.changeStart(10000));
    expect(result.current.selectedStart).toBe(
      DAY_END - result.current.duration,
    );
  });

  it("ogranicza czas trwania do końca dnia", () => {
    const { result } = renderHook(() => useTimelineBooking(freeRoom, TODAY));
    act(() => result.current.changeStart(180));
    act(() => result.current.changeDuration(120));
    expect(
      result.current.selectedStart + result.current.duration,
    ).toBeLessThanOrEqual(DAY_END);
  });
});

describe("getDefaultStart / isPastSlot", () => {
  it("zaokrągla w górę do kwadransa i mieści się w dniu", () => {
    expect(getDefaultStart({ minutes: 12 * 60 + 7 })).toBe(12 * 60 + 15);
    expect(getDefaultStart({ minutes: 12 * 60 + 15 })).toBe(12 * 60 + 30);
    expect(getDefaultStart({ minutes: 0 })).toBe(15);
    expect(getDefaultStart({ minutes: 21 * 60 }, 45)).toBe(21 * 60 + 15);
    expect(getDefaultStart({ minutes: 23 * 60 + 50 }, 45)).toBe(DAY_END - 45);
  });

  it("rozpoznaje miniony slot", () => {
    expect(isPastSlot(TODAY, 14 * 60, NOW)).toBe(true);
    expect(isPastSlot(TODAY, 15 * 60, NOW)).toBe(false);
    expect(isPastSlot("2026-10-20", 17 * 60, NOW)).toBe(true);
    expect(isPastSlot(TOMORROW, 8 * 60, NOW)).toBe(false);
  });
});
