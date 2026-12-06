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
    // Arrange
    const times = ["08:00", "14:15", "18:00"];

    // Act
    const minutes = times.map(parseTime);

    // Assert
    expect(minutes).toEqual([480, 855, 1080]);
  });

  it("formatuje minuty do HH:MM z zerami wiodącymi", () => {
    // Arrange
    const minutes = [480, 855];

    // Act
    const times = minutes.map(formatTime);

    // Assert
    expect(times).toEqual(["08:00", "14:15"]);
  });

  it("jest odwracalne", () => {
    // Arrange
    const time = "13:45";

    // Act
    const result = formatTime(parseTime(time));

    // Assert
    expect(result).toBe("13:45");
  });

  it("obsługuje pełną dobę: 00:00 na starcie, 23:59 jako koniec dnia", () => {
    // Act
    const startLabel = formatTime(DAY_START);
    const endMinutes = parseTime("23:59");
    const endLabel = formatTime(DAY_END);
    const lateMinutes = parseTime("22:00");

    // Assert
    expect(DAY_START).toBe(0);
    expect(startLabel).toBe("00:00");
    expect(endMinutes).toBe(DAY_END);
    expect(endLabel).toBe("23:59");
    expect(lateMinutes).toBe(22 * 60);
  });
});

describe("hasOverlap", () => {
  it("wykrywa nakładanie się przedziałów w tym samym dniu", () => {
    // Arrange
    const startsBefore = parseTime("14:00");
    const startsInside = parseTime("16:30");

    // Act
    const overlapsStart = hasOverlap(labBookings, TODAY, startsBefore, 45);
    const overlapsEnd = hasOverlap(labBookings, TODAY, startsInside, 60);

    // Assert
    expect(overlapsStart).toBe(true);
    expect(overlapsEnd).toBe(true);
  });

  it("nie traktuje styku przedziałów jako kolizji", () => {
    // Arrange
    const endsAtStart = parseTime("13:15");
    const startsAtEnd = parseTime("17:00");

    // Act
    const before = hasOverlap(labBookings, TODAY, endsAtStart, 60);
    const after = hasOverlap(labBookings, TODAY, startsAtEnd, 30);

    // Assert
    expect(before).toBe(false);
    expect(after).toBe(false);
  });

  it("ignoruje rezerwacje z innych dni", () => {
    // Arrange
    const start = parseTime("15:00");

    // Act
    const result = hasOverlap(labBookings, TOMORROW, start, 60);

    // Assert
    expect(result).toBe(false);
  });

  it("zwraca false dla pustej listy rezerwacji", () => {
    // Arrange
    const start = parseTime("10:00");

    // Act
    const result = hasOverlap([], TODAY, start, 60);

    // Assert
    expect(result).toBe(false);
  });
});

describe("getRoomStatus", () => {
  it("zwraca busy, gdy trwa aktywna rezerwacja", () => {
    // Act
    const status = getRoomStatus(labBookings, NOW);

    // Assert
    expect(status).toBe("busy");
  });

  it("zwraca reserved, gdy rezerwacja jest w przyszłości", () => {
    // Arrange
    const laterToday: Booking[] = [
      { id: "x", date: TODAY, start: "18:00", end: "19:00", title: "x" },
    ];
    const tomorrow: Booking[] = [
      { id: "x", date: TOMORROW, start: "08:00", end: "09:00", title: "x" },
    ];

    // Act
    const laterTodayStatus = getRoomStatus(laterToday, NOW);
    const tomorrowStatus = getRoomStatus(tomorrow, NOW);

    // Assert
    expect(laterTodayStatus).toBe("reserved");
    expect(tomorrowStatus).toBe("reserved");
  });

  it("zwraca free bez rezerwacji lub gdy wszystkie już minęły", () => {
    // Arrange
    const past: Booking[] = [
      { id: "x", date: TODAY, start: "08:00", end: "09:00", title: "x" },
    ];

    // Act
    const noBookings = getRoomStatus([], NOW);
    const pastBookings = getRoomStatus(past, NOW);

    // Assert
    expect(noBookings).toBe("free");
    expect(pastBookings).toBe("free");
  });
});

describe("getSlotStatus", () => {
  it("busy, gdy w tej chwili trwa rezerwacja (niezależnie od wybranego przedziału)", () => {
    // Arrange
    const start = parseTime("09:00");

    // Act
    const status = getSlotStatus(labBookings, [TOMORROW], start, 45, NOW);

    // Assert
    expect(status).toBe("busy");
  });

  it("reserved, gdy wybrany przedział koliduje, a sala nie jest teraz zajęta", () => {
    // Arrange
    const later = { date: TODAY, minutes: 10 * 60 };
    const start = parseTime("14:00");

    // Act
    const status = getSlotStatus(labBookings, [TODAY], start, 45, later);

    // Assert
    expect(status).toBe("reserved");
  });

  it("free, gdy przedział jest wolny i sala nie jest teraz zajęta", () => {
    // Arrange
    const later = { date: TODAY, minutes: 10 * 60 };

    // Act
    const freeSameDay = getSlotStatus(labBookings, [TODAY], parseTime("09:00"), 45, later);
    const freeOtherDay = getSlotStatus(labBookings, [TOMORROW], parseTime("14:30"), 45, later);

    // Assert
    expect(freeSameDay).toBe("free");
    expect(freeOtherDay).toBe("free");
  });
});

describe("clampStart / clampDuration", () => {
  it("ogranicza start do granic dnia", () => {
    // Act
    const tooEarly = clampStart(0, 45);
    const tooLate = clampStart(DAY_END, 45);

    // Assert
    expect(tooEarly).toBe(DAY_START);
    expect(tooLate).toBe(DAY_END - 45);
  });

  it("ogranicza czas trwania", () => {
    // Act
    const tooShort = clampDuration(5, DAY_START);
    const tooLong = clampDuration(9999, DAY_START);
    const nearMidnight = clampDuration(120, parseTime("23:00"));

    // Assert
    expect(tooShort).toBe(15);
    expect(tooLong).toBe(DAY_END - DAY_START);
    expect(nearMidnight).toBe(60);
  });
});

describe("useTimelineBooking", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("domyślny start to najbliższy przyszły kwadrans (czas kampusu), 45 min", () => {
    // Arrange
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-21T10:07:00.000Z"));

    // Act
    const { result } = renderHook(() => useTimelineBooking(freeRoom, TODAY));

    // Assert
    expect(result.current.selectedStart).toBe(12 * 60 + 15);
    expect(result.current.duration).toBe(45);
    expect(result.current.isOverlapping).toBe(false);
    expect(result.current.roomStatus).toBe("free");
  });

  it("wykrywa kolizję z istniejącą rezerwacją", () => {
    // Arrange
    const start = 14 * 60;

    // Act
    const { result } = renderHook(() => useTimelineBooking(labRoom, TODAY, start));

    // Assert
    expect(result.current.isOverlapping).toBe(true);
  });

  it("wykrywa kolizję w dowolnym dniu wybranego zakresu", () => {
    // Arrange
    const start = 14 * 60;

    // Act
    const { result } = renderHook(() =>
      useTimelineBooking(labRoom, TODAY, start, 45, TOMORROW),
    );

    // Assert
    expect(result.current.isOverlapping).toBe(true);
  });

  it("setSlot ustawia start i czas trwania naraz, w granicach doby", () => {
    // Arrange
    const { result } = renderHook(() => useTimelineBooking(freeRoom, TODAY));

    // Act
    act(() => result.current.setSlot(16 * 60, 120));
    const afterFirst = {
      start: result.current.selectedStart,
      duration: result.current.duration,
    };
    act(() => result.current.setSlot(23 * 60, 120));

    // Assert
    expect(afterFirst).toEqual({ start: 16 * 60, duration: 120 });
    expect(result.current.selectedStart + result.current.duration).toBeLessThanOrEqual(DAY_END);
  });

  it("nie zgłasza kolizji, gdy zakres nie obejmuje dnia z rezerwacją", () => {
    // Arrange
    const start = 14 * 60;

    // Act
    const { result } = renderHook(() =>
      useTimelineBooking(labRoom, TOMORROW, start, 45, "2026-10-23"),
    );

    // Assert
    expect(result.current.isOverlapping).toBe(false);
  });

  it("zwraca brak kolizji, gdy nie wybrano sali", () => {
    // Act
    const { result } = renderHook(() => useTimelineBooking(null, TODAY));

    // Assert
    expect(result.current.isOverlapping).toBe(false);
  });

  it("nie wychodzi poza granice dnia", () => {
    // Arrange
    const { result } = renderHook(() => useTimelineBooking(freeRoom, TODAY));

    // Act
    act(() => result.current.changeStart(-10000));
    const afterEarly = result.current.selectedStart;
    act(() => result.current.changeStart(10000));

    // Assert
    expect(afterEarly).toBe(DAY_START);
    expect(result.current.selectedStart).toBe(
      DAY_END - result.current.duration,
    );
  });

  it("ogranicza czas trwania do końca dnia", () => {
    // Arrange
    const { result } = renderHook(() => useTimelineBooking(freeRoom, TODAY));

    // Act
    act(() => result.current.changeStart(180));
    act(() => result.current.changeDuration(120));

    // Assert
    expect(
      result.current.selectedStart + result.current.duration,
    ).toBeLessThanOrEqual(DAY_END);
  });
});

describe("getDefaultStart / isPastSlot", () => {
  it("zaokrągla w górę do kwadransa i mieści się w dniu", () => {
    // Act
    const roundedUp = getDefaultStart({ minutes: 12 * 60 + 7 });
    const onQuarter = getDefaultStart({ minutes: 12 * 60 + 15 });
    const atMidnight = getDefaultStart({ minutes: 0 });
    const evening = getDefaultStart({ minutes: 21 * 60 }, 45);
    const lateNight = getDefaultStart({ minutes: 23 * 60 + 50 }, 45);

    // Assert
    expect(roundedUp).toBe(12 * 60 + 15);
    expect(onQuarter).toBe(12 * 60 + 30);
    expect(atMidnight).toBe(15);
    expect(evening).toBe(21 * 60 + 15);
    expect(lateNight).toBe(DAY_END - 45);
  });

  it("rozpoznaje miniony slot", () => {
    // Act
    const earlierToday = isPastSlot(TODAY, 14 * 60, NOW);
    const rightNow = isPastSlot(TODAY, 15 * 60, NOW);
    const yesterday = isPastSlot("2026-10-20", 17 * 60, NOW);
    const tomorrow = isPastSlot(TOMORROW, 8 * 60, NOW);

    // Assert
    expect(earlierToday).toBe(true);
    expect(rightNow).toBe(false);
    expect(yesterday).toBe(true);
    expect(tomorrow).toBe(false);
  });
});
