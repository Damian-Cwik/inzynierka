import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { MonthCalendar } from "@/components/dashboard/MonthCalendar";
import {
  BOOKING_HORIZON_DAYS,
  addDays,
  formatDateLabel,
  formatDateLong,
  getTodayIsoDate,
} from "@/lib/date";

interface DatePickerProps {
  value: string;
  onChange: (isoDate: string) => void;
}

export function DatePicker({ value, onChange }: DatePickerProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);

  const today = getTodayIsoDate();
  const maxDate = addDays(today, BOOKING_HORIZON_DAYS);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const shiftDay = (delta: number): void => {
    const next = addDays(value, delta);
    if (next < today || next > maxDate) return;
    onChange(next);
  };

  const selectDate = (isoDate: string): void => {
    onChange(isoDate);
    setIsOpen(false);
  };

  const arrowClass =
    "flex h-8 w-8 items-center justify-center rounded-full text-[#0F5C4E] transition-colors hover:bg-[#F4F9F8] disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent";

  return (
    <div className="flex items-center justify-between gap-4 sm:justify-start">
      <span className="w-12 text-sm font-bold text-gray-700">Data</span>

      <div className="flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2 py-1 shadow-[0_2px_10px_rgb(0,0,0,0.02)]">
        <button
          type="button"
          aria-label="Poprzedni dzień"
          disabled={value <= today}
          onClick={() => shiftDay(-1)}
          className={arrowClass}
        >
          <ChevronLeft className="h-4 w-4 stroke-3" />
        </button>

        <button
          type="button"
          aria-label={`Wybierz datę, obecnie: ${formatDateLong(value)}`}
          aria-haspopup="dialog"
          onClick={() => setIsOpen(true)}
          className="flex w-36 items-center justify-center gap-2 rounded-full px-2 py-1 text-sm font-extrabold text-gray-900 transition-colors hover:bg-[#F4F9F8]"
        >
          <CalendarDays className="h-4 w-4 shrink-0 text-[#0F5C4E]" />
          <span className="truncate">{formatDateLabel(value)}</span>
        </button>

        <button
          type="button"
          aria-label="Następny dzień"
          disabled={value >= maxDate}
          onClick={() => shiftDay(1)}
          className={arrowClass}
        >
          <ChevronRight className="h-4 w-4 stroke-3" />
        </button>
      </div>

      {isOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Wybór daty"
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-90 flex items-end justify-center bg-gray-900/40 p-4 backdrop-blur-sm sm:items-center"
          >
            <div
              onClick={(event) => event.stopPropagation()}
              className="flex w-full max-w-95 flex-col gap-5 rounded-[2rem] bg-white p-6 shadow-[0_20px_60px_rgb(0,0,0,0.1)] sm:p-8"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-xl font-bold text-gray-900">
                    Wybierz datę
                  </h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {formatDateLong(value)}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Zamknij"
                  onClick={() => setIsOpen(false)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F7F8FA] text-gray-400 transition-colors hover:text-gray-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <MonthCalendar
                value={value}
                minDate={today}
                maxDate={maxDate}
                onSelect={selectDate}
              />

              <button
                type="button"
                disabled={value === today}
                onClick={() => selectDate(today)}
                className="w-full rounded-full bg-[#E6F0EE] py-3.5 text-sm font-bold text-[#0F5C4E] transition-colors hover:bg-[#D0E3DF] disabled:cursor-not-allowed disabled:bg-[#F7F8FA] disabled:text-gray-400"
              >
                Przejdź do dzisiaj
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
