import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  WEEKDAY_LABELS,
  formatDateLong,
  formatMonthLabel,
  getMonthGrid,
  getTodayIsoDate,
  parseIsoDate,
  toIsoDate,
} from "@/lib/date";

interface MonthCalendarProps {
  value: string;
  minDate: string;
  maxDate: string;
  onSelect: (isoDate: string) => void;
}

interface ViewMonth {
  year: number;
  month: number;
}

export function MonthCalendar({
  value,
  minDate,
  maxDate,
  onSelect,
}: MonthCalendarProps) {
  const [view, setView] = useState<ViewMonth>(() => {
    const date = parseIsoDate(value);
    return { year: date.getFullYear(), month: date.getMonth() };
  });

  const today = getTodayIsoDate();
  const days = getMonthGrid(view.year, view.month);

  // Daty ISO porównują się poprawnie leksykograficznie.
  const canGoPrev = toIsoDate(new Date(view.year, view.month, 0)) >= minDate;
  const canGoNext =
    toIsoDate(new Date(view.year, view.month + 1, 1)) <= maxDate;

  const shiftMonth = (delta: number): void => {
    setView(({ year, month }) => {
      const date = new Date(year, month + delta, 1);
      return { year: date.getFullYear(), month: date.getMonth() };
    });
  };

  const navButtonClass =
    "flex h-9 w-9 items-center justify-center rounded-full bg-[#F7F8FA] text-[#0F5C4E] transition-colors hover:bg-[#E6F0EE] disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-[#F7F8FA]";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Poprzedni miesiąc"
          disabled={!canGoPrev}
          onClick={() => shiftMonth(-1)}
          className={navButtonClass}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span aria-live="polite" className="text-sm font-bold text-gray-900">
          {formatMonthLabel(view.year, view.month)}
        </span>
        <button
          type="button"
          aria-label="Następny miesiąc"
          disabled={!canGoNext}
          onClick={() => shiftMonth(1)}
          className={navButtonClass}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {WEEKDAY_LABELS.map((label) => (
          <span
            key={label}
            className="py-1 text-center text-xs font-bold text-gray-400"
          >
            {label}
          </span>
        ))}

        {days.map((day) => {
          if (!day.inMonth) {
            return <span key={day.isoDate} aria-hidden="true" />;
          }

          const isSelected = day.isoDate === value;
          const isToday = day.isoDate === today;
          const isDisabled = day.isoDate < minDate || day.isoDate > maxDate;

          return (
            <button
              key={day.isoDate}
              type="button"
              disabled={isDisabled}
              aria-label={formatDateLong(day.isoDate)}
              aria-pressed={isSelected}
              onClick={() => onSelect(day.isoDate)}
              className={`flex aspect-square items-center justify-center rounded-full text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:text-gray-300 ${
                isSelected
                  ? "bg-[#0F5C4E] text-white shadow-md shadow-[#0F5C4E]/20"
                  : isToday
                    ? "bg-[#E6F0EE] font-bold text-[#0F5C4E] hover:bg-[#D0E3DF]"
                    : "text-gray-700 hover:bg-[#F4F9F8] disabled:hover:bg-transparent"
              }`}
            >
              {day.day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
