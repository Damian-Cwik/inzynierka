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
  /** Początek zaznaczonego zakresu. */
  value: string;
  /** Koniec zaznaczonego zakresu (włącznie). */
  endValue: string;
  minDate: string;
  maxDate: string;
  onSelect: (isoDate: string) => void;
}

interface ViewMonth {
  year: number;
  month: number;
}

const BAND_CLASS = "absolute inset-y-0 bg-[#E6F0EE]";

export function MonthCalendar({
  value,
  endValue,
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
  const hasRange = value !== endValue;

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

      {/* Bez poziomych przerw: pasek zakresu musi tworzyć ciągłą wstęgę. */}
      <div className="grid grid-cols-7 gap-y-1">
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

          const isStart = day.isoDate === value;
          const isEnd = day.isoDate === endValue;
          const isEndpoint = isStart || isEnd;
          const isInRange = day.isoDate > value && day.isoDate < endValue;
          const isToday = day.isoDate === today;
          const isDisabled = day.isoDate < minDate || day.isoDate > maxDate;

          // Wstęga w tle komórki: pełna dla dni środkowych, połowa dla krańców.
          let bandPosition: string | null = null;
          if (isInRange) bandPosition = "inset-x-0";
          else if (isStart && hasRange) bandPosition = "left-1/2 right-0";
          else if (isEnd && hasRange) bandPosition = "left-0 right-1/2";

          let textClass: string;
          if (isEndpoint) {
            textClass =
              "rounded-full bg-[#0F5C4E] text-white shadow-md shadow-[#0F5C4E]/20";
          } else if (isInRange) {
            textClass = "text-[#0F5C4E]";
          } else if (isToday) {
            textClass =
              "rounded-full bg-[#F4F9F8] font-bold text-[#0F5C4E] hover:bg-[#E6F0EE]";
          } else {
            textClass =
              "rounded-full text-gray-700 hover:bg-[#F4F9F8] disabled:hover:bg-transparent";
          }

          return (
            <div key={day.isoDate} className="relative aspect-square">
              {bandPosition && (
                <span
                  aria-hidden="true"
                  className={`${BAND_CLASS} ${bandPosition}`}
                />
              )}
              <button
                type="button"
                disabled={isDisabled}
                aria-label={formatDateLong(day.isoDate)}
                aria-pressed={isEndpoint}
                onClick={() => onSelect(day.isoDate)}
                className={`relative flex h-full w-full items-center justify-center text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:text-gray-300 ${textClass}`}
              >
                {day.day}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
