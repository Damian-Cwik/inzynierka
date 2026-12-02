import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
} from "lucide-react";
import { formatTime } from "@/hooks/useTimelineBooking";
import { floorLabel } from "@/lib/campus";
import { formatDateLabel, formatDateRangeLabel } from "@/lib/date";
import type { Room, RoomStatus } from "@/types/dashboard";

interface RoomDetailsTabProps {
  room: Room | null;
  date: string;
  endDate: string;
  activeFloor: number;
  selectedStart: number;
  duration: number;
  roomStatus: RoomStatus;
  isOverlapping: boolean;
  isPast: boolean;
  onReserve: () => void;
  /** Student tylko przegląda - bez przycisku rezerwacji. */
  canReserve?: boolean;
}

export function RoomDetailsTab({
  room,
  date,
  endDate,
  activeFloor,
  selectedStart,
  duration,
  roomStatus,
  isOverlapping,
  isPast,
  onReserve,
  canReserve = true,
}: RoomDetailsTabProps) {
  if (!room) {
    return (
      <div className="flex flex-1 items-center justify-center px-6 pb-6 text-sm font-bold text-gray-500">
        Wybierz salę na mapie.
      </div>
    );
  }

  const isBlocked = isOverlapping || isPast || room.isPlaceholder;
  const blockedLabel = room.isPlaceholder
    ? "Sala niedostępna"
    : isPast
      ? "Termin minął"
      : "Występuje kolizja";
  const range = `${formatTime(selectedStart)} - ${formatTime(selectedStart + duration)}`;
  const dayBookings = room.bookings.filter((b) => b.date === date);
  const statusMeta: Record<RoomStatus, { label: string; color: string }> = {
    free: { label: "Wolna", color: "#10B981" },
    reserved: { label: "Zarezerwowana", color: "#F59E0B" },
    busy: { label: "Zajęta", color: "#EF4444" },
  };
  const { label: statusLabel, color: statusColor } = statusMeta[roomStatus];

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-6 pt-2 pb-6">
      <div className="mb-6">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-2xl font-bold text-[#0F5C4E]">
            {room.signature}
          </span>
          <span className="flex items-center gap-1.5 rounded-full border border-gray-100 bg-[#F7F8FA] px-3 py-1.5 text-xs font-bold text-gray-500">
            <MapPin className="h-3.5 w-3.5 text-[#0F5C4E]" />
            Budynek {room.buildingCode}, {floorLabel(activeFloor)}
          </span>
        </div>
        <h2 className="text-xl leading-tight font-bold text-gray-900">
          {room.name}
        </h2>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3">
        <div className="flex flex-col items-center justify-center rounded-2xl bg-[#F7F8FA] p-4 text-center">
          <Clock className="mb-2 h-6 w-6 text-gray-700" />
          <span className="text-sm font-bold text-gray-900">
            Wybrany przedział
          </span>
          <span className="mt-0.5 text-xs font-bold text-[#0F5C4E]">
            {formatDateRangeLabel(date, endDate)}
          </span>
          <span className="font-mono text-xs text-gray-500">{range}</span>
        </div>
        <div className="flex flex-col items-center justify-center rounded-2xl bg-[#F7F8FA] p-4 text-center">
          {roomStatus === "free" ? (
            <CheckCircle2
              className="mb-2 h-6 w-6"
              style={{ color: statusColor }}
            />
          ) : (
            <AlertCircle
              className="mb-2 h-6 w-6"
              style={{ color: statusColor }}
            />
          )}
          <span className="text-sm font-bold text-gray-900">Status sali</span>
          <span
            className="mt-0.5 text-xs font-bold"
            style={{ color: statusColor }}
          >
            {statusLabel}
          </span>
        </div>
      </div>

      <div className="mb-6">
        <div className="mb-3 flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-gray-400" />
          <h3 className="text-sm font-bold text-gray-900">
            Zarejestrowane rezerwacje · {formatDateLabel(date)}
          </h3>
        </div>

        <div className="space-y-2">
          {dayBookings.length > 0 ? (
            dayBookings.map((b, idx) => (
              <div
                key={`${b.start}-${idx}`}
                className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-[#F7F8FA] p-3"
              >
                <div className="flex w-12 shrink-0 flex-col items-center justify-center">
                  <span className="text-xs font-bold text-[#FF8A00]">
                    {b.start}
                  </span>
                  <span className="text-[10px] font-medium text-gray-400">
                    {b.end}
                  </span>
                </div>
                <div className="h-8 w-0.5 rounded-full bg-gray-200"></div>
                <div className="line-clamp-2 text-xs font-bold text-gray-800">
                  {b.title}
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-2xl border border-[#0F5C4E]/10 bg-[#F4F9F8] p-4 text-center">
              <span className="text-xs font-bold text-[#0F5C4E]">
                Brak rezerwacji w tym dniu
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="mt-auto pt-4">
        {!canReserve ? (
          <p className="rounded-2xl bg-[#F4F9F8] p-4 text-center text-xs font-bold text-[#0F5C4E]">
            Rezerwacje mogą tworzyć wykładowcy i administratorzy.
          </p>
        ) : (
          <button
            type="button"
            disabled={isBlocked}
            onClick={onReserve}
            className={`flex w-full items-center justify-between rounded-full px-6 py-4 text-lg font-bold transition-colors sm:px-8 ${
              isBlocked
                ? "cursor-not-allowed border border-[#EF4444]/20 bg-[#FFF0E6] text-[#EF4444]"
                : "bg-[#0F5C4E] text-white shadow-lg shadow-[#0F5C4E]/20 hover:bg-[#0B443A]"
            }`}
          >
            <span>{isBlocked ? blockedLabel : "Zarezerwuj"}</span>
            <span className="text-sm">{range}</span>
          </button>
        )}
      </div>
    </div>
  );
}
