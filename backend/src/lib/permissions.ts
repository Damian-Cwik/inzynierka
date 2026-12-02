import { APP_ROLES } from "../db/schema.js";
import type { AppRole } from "../db/schema.js";

/** Na ile miesięcy do przodu wykładowca może rezerwować sale. */
export const LECTURER_HORIZON_MONTHS = 6;
/** Okno, w którym pokazujemy statusy sal (admin nie ma limitu rezerwacji). */
export const ADMIN_VIEW_HORIZON_MONTHS = 24;

/** Tylko wykładowca i admin mogą tworzyć, edytować i anulować rezerwacje. */
export function canManageReservations(role: AppRole): boolean {
  return role === APP_ROLES.LECTURER || role === APP_ROLES.ADMIN;
}

export function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  result.setUTCMonth(result.getUTCMonth() + months);
  return result;
}

/** Najdalszy możliwy start rezerwacji. null = brak limitu (admin). */
export function bookingHorizonLimit(role: AppRole, now: Date): Date | null {
  if (role === APP_ROLES.ADMIN) return null;
  return addMonths(now, LECTURER_HORIZON_MONTHS);
}

/** Do kiedy pokazujemy statusy sal i wolne okna. */
export function viewHorizonLimit(role: AppRole, now: Date): Date {
  return addMonths(
    now,
    role === APP_ROLES.ADMIN
      ? ADMIN_VIEW_HORIZON_MONTHS
      : LECTURER_HORIZON_MONTHS,
  );
}
