import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  X,
} from "lucide-react";
import { formatTime } from "@/hooks/useTimelineBooking";
import { formatDateRangeLabel, listDatesInRange } from "@/lib/date";

interface BookingModalProps {
  isOpen: boolean;
  roomId: string | null;
  date: string;
  /** Data końcowa zakresu (włącznie); domyślnie = date. */
  endDate?: string;
  selectedStart: number;
  duration: number;
  isOverlapping: boolean;
  onChangeStart: (deltaMins: number) => void;
  onChangeDuration: (deltaMins: number) => void;
  onClose: () => void;
  onSubmit: (title: string) => Promise<void>;
}

const SUCCESS_VISIBLE_MS = 1500;

interface MiniStepperProps {
  label: string;
  value: string;
  valueWidth: string;
  onDecrease: () => void;
  onIncrease: () => void;
}

function MiniStepper({
  label,
  value,
  valueWidth,
  onDecrease,
  onIncrease,
}: MiniStepperProps) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs font-bold tracking-wider text-gray-500 uppercase">
        {label}
      </span>
      <div className="flex items-center gap-1 rounded-full border border-gray-100 bg-[#F7F8FA] px-1.5 py-1">
        <button
          type="button"
          aria-label={`Zmniejsz: ${label}`}
          onClick={onDecrease}
          className="flex h-7 w-7 items-center justify-center rounded-full text-[#0F5C4E] transition-all hover:bg-white hover:shadow-sm"
        >
          <Minus className="h-3.5 w-3.5 stroke-[3]" />
        </button>
        <span
          className={`${valueWidth} text-center text-xs font-extrabold text-gray-900`}
        >
          {value}
        </span>
        <button
          type="button"
          aria-label={`Zwiększ: ${label}`}
          onClick={onIncrease}
          className="flex h-7 w-7 items-center justify-center rounded-full text-[#0F5C4E] transition-all hover:bg-white hover:shadow-sm"
        >
          <Plus className="h-3.5 w-3.5 stroke-[3]" />
        </button>
      </div>
    </div>
  );
}

export function BookingModal({
  isOpen,
  roomId,
  date,
  endDate = date,
  selectedStart,
  duration,
  isOverlapping,
  onChangeStart,
  onChangeDuration,
  onClose,
  onSubmit,
}: BookingModalProps) {
  const [isEditingTime, setIsEditingTime] = useState<boolean>(false);
  const [title, setTitle] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (!isOpen) return null;

  const range = `${formatTime(selectedStart)} - ${formatTime(selectedStart + duration)}`;

  const handleClose = (): void => {
    setIsEditingTime(false);
    setError(null);
    onClose();
  };

  const handleConfirm = async (): Promise<void> => {
    if (isOverlapping || isSubmitting) return;
    if (title.trim().length === 0) {
      setError("Podaj cel lub tytuł rezerwacji.");
      return;
    }
    setIsSubmitting(true);
    setError(null);

    try {
      await onSubmit(title.trim());
      setIsSuccess(true);
      timerRef.current = setTimeout(() => {
        setIsSuccess(false);
        setTitle("");
        setIsEditingTime(false);
        onClose();
      }, SUCCESS_VISIBLE_MS);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Nie udało się zapisać rezerwacji.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmLabel = isSubmitting
    ? "Zapisywanie…"
    : isOverlapping
      ? "Brak dostępności"
      : "Zatwierdź Rezerwację";

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/40 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[90dvh] w-full max-w-[420px] flex-col gap-5 overflow-y-auto rounded-[2rem] bg-white p-6 shadow-[0_20px_60px_rgb(0,0,0,0.1)] sm:p-8">
        {!isSuccess ? (
          <>
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-gray-900">
                  Potwierdź Rezerwację
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Sprawdź szczegóły przed zapisaniem w systemie.
                </p>
              </div>
              <button
                type="button"
                aria-label="Zamknij"
                onClick={handleClose}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F7F8FA] text-gray-400 transition-colors hover:text-gray-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-start justify-between gap-3 rounded-[1.5rem] border border-gray-100 bg-[#F7F8FA] p-4">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E6F0EE]">
                  <MapPin className="h-5 w-5 text-[#0F5C4E]" />
                </div>
                <div>
                  <h4 className="text-base leading-tight font-bold text-gray-900">
                    {roomId}
                  </h4>
                  <p className="mt-1 text-xs font-medium text-gray-500">
                    {formatDateRangeLabel(date, endDate)}, {range}
                    {endDate !== date &&
                      ` · ${listDatesInRange(date, endDate).length} dni`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsEditingTime((v) => !v)}
                className="rounded-full bg-[#E6F0EE] px-3.5 py-1.5 text-[11px] font-bold text-[#0F5C4E] transition-colors hover:bg-[#D0E3DF]"
              >
                {isEditingTime ? "Zwiń" : "Edytuj"}
              </button>
            </div>

            {isEditingTime && (
              <div className="animate-in fade-in slide-in-from-top-2 -mt-3 space-y-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm duration-200">
                <MiniStepper
                  label="Początek"
                  value={formatTime(selectedStart)}
                  valueWidth="w-12"
                  onDecrease={() => onChangeStart(-15)}
                  onIncrease={() => onChangeStart(15)}
                />
                <MiniStepper
                  label="Czas trwania"
                  value={`${duration} min`}
                  valueWidth="w-16"
                  onDecrease={() => onChangeDuration(-15)}
                  onIncrease={() => onChangeDuration(15)}
                />
              </div>
            )}

            {isOverlapping && (
              <div className="flex items-center gap-2 rounded-xl border border-[#EF4444]/20 bg-[#FFF0E6] p-2.5 text-[#EF4444]">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span className="text-[11px] leading-tight font-bold">
                  Wybrany czas pokrywa się z inną rezerwacją.
                </span>
              </div>
            )}

            <div className="space-y-2">
              <label
                htmlFor="booking-title"
                className="ml-2 text-xs font-bold tracking-wider text-gray-700 uppercase"
              >
                Cel / Tytuł
              </label>
              <input
                id="booking-title"
                type="text"
                required
                maxLength={100}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="np. Konsultacje ze studentami"
                className="w-full rounded-[1.5rem] border border-gray-100 bg-[#F7F8FA] px-5 py-4 text-sm font-medium transition-all focus:ring-2 focus:ring-[#0F5C4E]/20 focus:outline-none"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-[#EF4444]/20 bg-[#FFF0E6] p-3 text-xs font-bold text-[#EF4444]"
              >
                {error}
              </div>
            )}

            <div className="mt-2 flex flex-col gap-2">
              <button
                type="button"
                disabled={isOverlapping || isSubmitting}
                onClick={() => void handleConfirm()}
                className={`w-full rounded-full py-4 text-base font-bold transition-all ${
                  isOverlapping || isSubmitting
                    ? "cursor-not-allowed bg-gray-300 text-gray-500"
                    : "bg-[#0F5C4E] text-white shadow-lg shadow-[#0F5C4E]/20 hover:bg-[#0B443A]"
                }`}
              >
                {confirmLabel}
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="w-full rounded-full bg-transparent py-3.5 text-sm font-bold text-gray-500 transition-colors hover:bg-gray-50"
              >
                Anuluj
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center gap-5 py-8 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#10B981]/10">
              <CheckCircle2 className="h-10 w-10 text-[#10B981]" />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-gray-900">
                Zarezerwowano!
              </h3>
              <p className="mt-2 text-sm font-medium text-gray-500">
                Sala {roomId} została przypisana do Twojego konta.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
