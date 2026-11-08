import { ChevronDown, ChevronUp, Minus, Plus } from "lucide-react";
import type { RefObject } from "react";
import {
  DAY_DURATION,
  DAY_END,
  DAY_START,
  formatTime,
  parseTime,
} from "@/hooks/useTimelineBooking";
import type { DragStartEvent } from "@/hooks/useTimelineBooking";
import { DatePicker } from "@/components/dashboard/DatePicker";
import { formatDateRangeLabel } from "@/lib/date";
import type { DragMode, Room } from "@/types/dashboard";

interface TimelineSchedulerProps {
  rooms: Room[];
  selectedRoom: Room | null;
  activeFloor: number;
  selectedDate: string;
  endDate: string;
  isExpanded: boolean;
  selectedStart: number;
  duration: number;
  isOverlapping: boolean;
  dragMode: DragMode | null;
  timelineRef: RefObject<HTMLDivElement | null>;
  onToggleExpanded: () => void;
  onSelectRoom: (room: Room) => void;
  onChangeDateRange: (startDate: string, endDate: string) => void;
  onChangeStart: (deltaMins: number) => void;
  onChangeDuration: (deltaMins: number) => void;
  onStartMove: (e: DragStartEvent) => void;
  onStartResize: (e: DragStartEvent) => void;
}

/** Co 4 godziny; koniec doby 23:59 dopisywany osobno przy prawej krawędzi. */
const AXIS_HOURS = [0, 4, 8, 12, 16, 20];

interface StepperProps {
  label: string;
  value: string;
  labelWidth: string;
  valueWidth: string;
  onDecrease: () => void;
  onIncrease: () => void;
}

function Stepper({
  label,
  value,
  labelWidth,
  valueWidth,
  onDecrease,
  onIncrease,
}: StepperProps) {
  return (
    <div className="flex items-center justify-between gap-4 sm:justify-start">
      <span className={`${labelWidth} text-sm font-bold text-gray-700`}>
        {label}
      </span>
      <div className="flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2 py-1 shadow-[0_2px_10px_rgb(0,0,0,0.02)]">
        <button
          type="button"
          aria-label={`Zmniejsz: ${label}`}
          onClick={onDecrease}
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#0F5C4E] transition-colors hover:bg-[#F4F9F8]"
        >
          <Minus className="h-4 w-4 stroke-3" />
        </button>
        <span
          className={`${valueWidth} text-center text-sm font-extrabold text-gray-900`}
        >
          {value}
        </span>
        <button
          type="button"
          aria-label={`Zwiększ: ${label}`}
          onClick={onIncrease}
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#0F5C4E] transition-colors hover:bg-[#F4F9F8]"
        >
          <Plus className="h-4 w-4 stroke-3" />
        </button>
      </div>
    </div>
  );
}

export function TimelineScheduler({
  rooms,
  selectedRoom,
  activeFloor,
  selectedDate,
  isExpanded,
  selectedStart,
  duration,
  isOverlapping,
  dragMode,
  timelineRef,
  onToggleExpanded,
  onSelectRoom,
  onChangeStart,
  onChangeDuration,
  onStartMove,
  onStartResize,
  endDate,
  onChangeDateRange,
}: TimelineSchedulerProps) {
  const visibleRooms: Room[] = isExpanded
    ? rooms
    : selectedRoom
      ? [selectedRoom]
      : [];

  return (
    <section
      className={`z-10 flex shrink-0 flex-col border-t border-gray-50 bg-white px-4 pt-6 pb-6 transition-all duration-300 sm:px-8 ${
        isExpanded ? "max-h-[75dvh] lg:h-[360px] lg:max-h-none" : ""
      }`}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="text-base font-bold text-gray-900 sm:text-lg">
          {isExpanded ? (
            <>
              Harmonogram piętra{" "}
              {activeFloor === 0 ? "0 (Parter)" : activeFloor}{" "}
              <span className="font-medium text-gray-400">
                · {formatDateRangeLabel(selectedDate, endDate)}
              </span>
            </>
          ) : (
            <>
              Harmonogram Sali:{" "}
              <span className="text-[#0F5C4E]">{selectedRoom?.signature}</span>{" "}
              <span className="font-medium text-gray-400">
                · {formatDateRangeLabel(selectedDate, endDate)}
              </span>
            </>
          )}
        </span>
        <button
          type="button"
          onClick={onToggleExpanded}
          className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#F7F8FA] px-3 py-1.5 text-sm font-bold text-gray-600 transition-colors hover:bg-gray-100"
        >
          {isExpanded ? (
            <>
              <ChevronDown className="h-4 w-4" /> Zwiń listę
            </>
          ) : (
            <>
              <ChevronUp className="h-4 w-4" /> Porównaj sale
            </>
          )}
        </button>
      </div>

      <div
        className={`flex flex-col gap-3 overflow-y-auto pr-2 ${isExpanded ? "mb-4 min-h-0 flex-1" : ""}`}
      >
        {visibleRooms.map((room) => {
          const isSelectedRow = room.id === selectedRoom?.id;

          return (
            <div key={room.id} className="flex flex-col gap-1.5">
              {isExpanded && (
                <div className="flex items-center justify-between px-1">
                  <span
                    className={`text-xs font-bold ${isSelectedRow ? "text-[#0F5C4E]" : "text-gray-500"}`}
                  >
                    {room.signature} - {room.name}
                  </span>
                </div>
              )}

              <div
                ref={isSelectedRow ? timelineRef : null}
                onClick={() => onSelectRoom(room)}
                className={`relative h-12 w-full cursor-pointer overflow-hidden rounded-2xl border shadow-inner transition-colors select-none ${
                  isSelectedRow
                    ? "border-[#0F5C4E]/30 bg-[#F7F8FA]"
                    : "border-gray-100 bg-gray-50 hover:bg-gray-100"
                }`}
              >
                {room.bookings
                  .filter((b) => b.date === selectedDate)
                  .map((b, idx) => {
                    const sMins = parseTime(b.start);
                    const eMins = parseTime(b.end);
                    const left = ((sMins - DAY_START) / DAY_DURATION) * 100;
                    const width = ((eMins - sMins) / DAY_DURATION) * 100;

                    return (
                      <div
                        key={`${b.start}-${idx}`}
                        title={b.title}
                        className={`absolute h-full border-x border-white/50 ${
                          isSelectedRow
                            ? "bg-[#FFF0E6]"
                            : "bg-gray-200 opacity-60"
                        }`}
                        style={{ left: `${left}%`, width: `${width}%` }}
                      />
                    );
                  })}

                {isSelectedRow && (
                  <div
                    onMouseDown={onStartMove}
                    onTouchStart={onStartMove}
                    className={`absolute flex h-full cursor-grab touch-none items-center justify-between rounded-2xl shadow-md active:cursor-grabbing ${
                      isOverlapping ? "bg-[#EF4444]" : "bg-[#0F5C4E]"
                    } ${dragMode ? "transition-none" : "transition-all duration-200 ease-out"}`}
                    style={{
                      left: `${((selectedStart - DAY_START) / DAY_DURATION) * 100}%`,
                      width: `${(duration / DAY_DURATION) * 100}%`,
                    }}
                  >
                    <div className="pointer-events-none ml-3 flex flex-col gap-[2px] opacity-50">
                      <div className="h-1 w-1 rounded-full bg-white"></div>
                      <div className="h-1 w-1 rounded-full bg-white"></div>
                      <div className="h-1 w-1 rounded-full bg-white"></div>
                    </div>

                    {duration >= 60 && (
                      <span className="pointer-events-none px-2 text-xs font-bold whitespace-nowrap text-white">
                        {formatTime(selectedStart)} -{" "}
                        {formatTime(selectedStart + duration)}
                      </span>
                    )}

                    <div
                      onMouseDown={onStartResize}
                      onTouchStart={onStartResize}
                      className="group z-10 mr-1 flex h-full w-5 cursor-ew-resize touch-none items-center justify-center"
                    >
                      <div className="h-4 w-1 rounded-full bg-white/40 transition-colors group-hover:bg-white"></div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-2 pr-2">
        <div className="relative h-4 text-[11px] font-bold whitespace-nowrap text-gray-400">
          {AXIS_HOURS.map((hour) => (
            <span
              key={hour}
              className={`absolute top-0 ${hour === DAY_START ? "" : "-translate-x-1/2"}`}
              style={{
                left: `${((hour * 60 - DAY_START) / DAY_DURATION) * 100}%`,
              }}
            >
              {formatTime(hour * 60)}
            </span>
          ))}
          <span className="absolute top-0 right-0">{formatTime(DAY_END)}</span>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center sm:gap-x-8">
        <DatePicker
          value={selectedDate}
          endValue={endDate}
          onChange={onChangeDateRange}
        />
        <Stepper
          label="Początek"
          value={formatTime(selectedStart)}
          labelWidth="w-16"
          valueWidth="w-16"
          onDecrease={() => onChangeStart(-15)}
          onIncrease={() => onChangeStart(15)}
        />
        <Stepper
          label="Czas"
          value={`${duration} min`}
          labelWidth="w-14"
          valueWidth="w-20"
          onDecrease={() => onChangeDuration(-15)}
          onIncrease={() => onChangeDuration(15)}
        />
      </div>
    </section>
  );
}
