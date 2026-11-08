const LOCALE = "pl-PL";

export const BOOKING_HORIZON_DAYS = 90;

export const WEEKDAY_LABELS: readonly string[] = [
  "Pn",
  "Wt",
  "Śr",
  "Cz",
  "Pt",
  "So",
  "Nd",
];

const shortFormatter = new Intl.DateTimeFormat(LOCALE, {
  weekday: "short",
  day: "numeric",
  month: "short",
});

const longFormatter = new Intl.DateTimeFormat(LOCALE, {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

const monthFormatter = new Intl.DateTimeFormat(LOCALE, {
  month: "long",
  year: "numeric",
});

const pad = (value: number): string => value.toString().padStart(2, "0");

const capitalize = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1);

export const toIsoDate = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const parseIsoDate = (isoDate: string): Date => {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1);
};

export const getTodayIsoDate = (): string => toIsoDate(new Date());

export const addDays = (isoDate: string, days: number): string => {
  const date = parseIsoDate(isoDate);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
};

/** Wszystkie daty od `from` do `to` włącznie (pusta tablica, gdy to < from). */
export const listDatesInRange = (from: string, to: string): string[] => {
  const dates: string[] = [];
  for (let current = from; current <= to; current = addDays(current, 1)) {
    dates.push(current);
  }
  return dates;
};

export const formatDateRangeLabel = (from: string, to: string): string =>
  from === to
    ? formatDateLabel(from)
    : `${formatDateLabel(from)} – ${formatDateLabel(to)}`;

export const formatDateRangeLong = (from: string, to: string): string =>
  from === to
    ? formatDateLong(from)
    : `${formatDateLong(from)} – ${formatDateLong(to)}`;

export const formatDateLabel = (isoDate: string): string => {
  const today = getTodayIsoDate();
  if (isoDate === today) return "Dzisiaj";
  if (isoDate === addDays(today, 1)) return "Jutro";
  return capitalize(shortFormatter.format(parseIsoDate(isoDate)));
};

export const formatDateLong = (isoDate: string): string =>
  capitalize(longFormatter.format(parseIsoDate(isoDate)));

export const formatMonthLabel = (year: number, month: number): string =>
  capitalize(monthFormatter.format(new Date(year, month, 1)));

export interface CalendarDay {
  isoDate: string;
  day: number;
  inMonth: boolean;
}

export const getMonthGrid = (year: number, month: number): CalendarDay[] => {
  const firstOfMonth = new Date(year, month, 1);
  const offset = (firstOfMonth.getDay() + 6) % 7;

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(year, month, 1 - offset + index);
    return {
      isoDate: toIsoDate(date),
      day: date.getDate(),
      inMonth: date.getMonth() === month,
    };
  });
};
