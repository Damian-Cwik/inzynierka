import { useEffect, useRef, useState } from "react";
import type {
  MouseEvent as ReactMouseEvent,
  RefObject,
  TouchEvent as ReactTouchEvent,
} from "react";
import { useCampusNow } from "@/hooks/useCampusNow";
import { campusNow } from "@/lib/campusTime";
import type { WallTime } from "@/lib/campusTime";
import { listDatesInRange } from "@/lib/date";
import type { Booking, DragMode, Room, RoomStatus } from "@/types/dashboard";

/** Pełna doba: 00:00 - koniec doby (wyświetlany jako 23:59). */
export const DAY_START = 0;
export const DAY_END = 24 * 60;
const END_OF_DAY_LABEL = "23:59";
export const DAY_DURATION = DAY_END - DAY_START;
export const SNAP_MINUTES = 15;
export const MIN_DURATION = 15;
export type DragStartEvent =
  ReactMouseEvent<HTMLElement> | ReactTouchEvent<HTMLElement>;
type PointerLikeEvent = MouseEvent | TouchEvent | DragStartEvent;

/** "23:59" jako koniec rezerwacji oznacza koniec doby (1440 min). */
export const parseTime = (timeStr: string): number => {
  if (timeStr === END_OF_DAY_LABEL) return DAY_END;
  const [h, m] = timeStr.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};

export const formatTime = (minutes: number): string => {
  if (minutes >= DAY_END) return END_OF_DAY_LABEL;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}`;
};

export const hasOverlap = (
  bookings: Booking[],
  date: string,
  start: number,
  duration: number,
): boolean => {
  const end = start + duration;
  return bookings.some(
    (b) =>
      b.date === date && start < parseTime(b.end) && end > parseTime(b.start),
  );
};

/**
 * Status sali względem chwili `now` (czas kampusu: data + minuty od północy):
 * - busy: trwa aktywna rezerwacja,
 * - reserved: istnieje rezerwacja w przyszłości,
 * - free: brak aktywnych i przyszłych rezerwacji.
 */
export const getRoomStatus = (
  bookings: Booking[],
  now: Pick<WallTime, "date" | "minutes"> = campusNow(),
): RoomStatus => {
  let status: RoomStatus = "free";

  for (const b of bookings) {
    const bStart = parseTime(b.start);
    const bEnd = parseTime(b.end);
    if (b.date === now.date && now.minutes >= bStart && now.minutes < bEnd) {
      return "busy";
    }
    if (b.date > now.date || (b.date === now.date && bStart > now.minutes)) {
      status = "reserved";
    }
  }
  return status;
};

/**
 * Status sali:
 * - busy: w TEJ CHWILI (czas kampusu) trwa rezerwacja,
 * - reserved: wybrany na osi czasu przedział (zakres dat + godziny) koliduje z rezerwacją,
 * - free: wybrany przedział jest wolny, a sala nie jest teraz zajęta.
 */
export const getSlotStatus = (
  bookings: Booking[],
  dates: string[],
  start: number,
  duration: number,
  now: Pick<WallTime, "date" | "minutes"> = campusNow(),
): RoomStatus => {
  const isBusyNow = bookings.some(
    (b) =>
      b.date === now.date &&
      now.minutes >= parseTime(b.start) &&
      now.minutes < parseTime(b.end),
  );
  if (isBusyNow) return "busy";
  return dates.some((date) => hasOverlap(bookings, date, start, duration))
    ? "reserved"
    : "free";
};

/** Najbliższy przyszły kwadrans, w granicach dnia rezerwacji. */
export const getDefaultStart = (
  now: Pick<WallTime, "minutes"> = campusNow(),
  duration: number = 45,
): number => {
  const next = Math.ceil((now.minutes + 1) / SNAP_MINUTES) * SNAP_MINUTES;
  return Math.min(Math.max(next, DAY_START), DAY_END - duration);
};

/** Czy wybrany przedział zaczyna się w przeszłości (czas kampusu). */
export const isPastSlot = (
  date: string,
  start: number,
  now: Pick<WallTime, "date" | "minutes">,
): boolean => date < now.date || (date === now.date && start < now.minutes);

export const clampStart = (start: number, duration: number): number => {
  if (start < DAY_START) return DAY_START;
  if (start + duration > DAY_END) return DAY_END - duration;
  return start;
};

export const clampDuration = (duration: number, start: number): number => {
  if (duration < MIN_DURATION) return MIN_DURATION;
  if (start + duration > DAY_END) return DAY_END - start;
  return duration;
};

const snap = (minutes: number): number =>
  Math.round(minutes / SNAP_MINUTES) * SNAP_MINUTES;

const getClientX = (e: PointerLikeEvent): number => {
  if ("touches" in e) {
    const touch = e.touches.length > 0 ? e.touches[0] : e.changedTouches[0];
    return touch ? touch.clientX : 0;
  }
  return e.clientX;
};

interface DragState {
  mode: DragMode;
  startX: number;
  initialStart: number;
  initialDuration: number;
}

export interface UseTimelineBookingResult {
  selectedStart: number;
  duration: number;
  dragMode: DragMode | null;
  isOverlapping: boolean;
  isPast: boolean;
  roomStatus: RoomStatus;
  timelineRef: RefObject<HTMLDivElement | null>;
  changeStart: (deltaMins: number) => void;
  changeDuration: (deltaMins: number) => void;
  /** Ustawia przedział naraz (start i czas trwania w minutach). */
  setSlot: (start: number, duration: number) => void;
  startMove: (e: DragStartEvent) => void;
  startResize: (e: DragStartEvent) => void;
  getStatusFor: (room: Room) => RoomStatus;
}

export function useTimelineBooking(
  selectedRoom: Room | null,
  selectedDate: string,
  initialStart?: number,
  initialDuration: number = 45,
  endDate: string = selectedDate,
): UseTimelineBookingResult {
  const now = useCampusNow();
  const [selectedStart, setSelectedStart] = useState<number>(
    () => initialStart ?? getDefaultStart(campusNow(), initialDuration),
  );
  const [duration, setDuration] = useState<number>(initialDuration);
  const [dragMode, setDragMode] = useState<DragMode | null>(null);
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);

  const changeStart = (deltaMins: number): void => {
    setSelectedStart((prev) => clampStart(prev + deltaMins, duration));
  };

  const changeDuration = (deltaMins: number): void => {
    setDuration((prev) => clampDuration(prev + deltaMins, selectedStart));
  };

  const setSlot = (start: number, nextDuration: number): void => {
    const safeDuration = clampDuration(snap(nextDuration), 0);
    setDuration(safeDuration);
    setSelectedStart(clampStart(snap(start), safeDuration));
  };

  const beginDrag = (mode: DragMode, e: DragStartEvent): void => {
    if (e.type === "mousedown") e.preventDefault();
    if (mode === "resize") e.stopPropagation();
    dragRef.current = {
      mode,
      startX: getClientX(e),
      initialStart: selectedStart,
      initialDuration: duration,
    };
    setDragMode(mode);
  };

  const startMove = (e: DragStartEvent): void => beginDrag("move", e);
  const startResize = (e: DragStartEvent): void => beginDrag("resize", e);

  useEffect(() => {
    if (!dragMode) return;

    const handleMove = (e: MouseEvent | TouchEvent): void => {
      const drag = dragRef.current;
      const track = timelineRef.current;
      if (!drag || !track) return;
      if (e.type === "touchmove" && e.cancelable) e.preventDefault();

      const rect = track.getBoundingClientRect();
      if (rect.width === 0) return;
      const deltaMins =
        ((getClientX(e) - drag.startX) / rect.width) * DAY_DURATION;

      if (drag.mode === "move") {
        setSelectedStart(
          clampStart(snap(drag.initialStart + deltaMins), drag.initialDuration),
        );
      } else {
        setDuration(
          clampDuration(
            snap(drag.initialDuration + deltaMins),
            drag.initialStart,
          ),
        );
      }
    };

    const handleEnd = (): void => {
      dragRef.current = null;
      setDragMode(null);
    };

    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", handleEnd);
    window.addEventListener("touchmove", handleMove, { passive: false });
    window.addEventListener("touchend", handleEnd);
    window.addEventListener("touchcancel", handleEnd);

    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", handleEnd);
      window.removeEventListener("touchmove", handleMove);
      window.removeEventListener("touchend", handleEnd);
      window.removeEventListener("touchcancel", handleEnd);
    };
  }, [dragMode]);

  // Kolizja w którymkolwiek dniu zakresu [selectedDate, endDate].
  const isOverlapping = selectedRoom
    ? listDatesInRange(selectedDate, endDate).some((date) =>
        hasOverlap(selectedRoom.bookings, date, selectedStart, duration),
      )
    : false;
  const rangeDates = listDatesInRange(selectedDate, endDate);
  const getStatusFor = (room: Room): RoomStatus =>
    getSlotStatus(room.bookings, rangeDates, selectedStart, duration, now);
  const roomStatus: RoomStatus = selectedRoom
    ? getStatusFor(selectedRoom)
    : "free";
  const isPast = isPastSlot(selectedDate, selectedStart, now);


  return {
    selectedStart,
    duration,
    dragMode,
    isOverlapping,
    isPast,
    roomStatus,
    timelineRef,
    changeStart,
    changeDuration,
    setSlot,
    startMove,
    startResize,
    getStatusFor,
  };
}
