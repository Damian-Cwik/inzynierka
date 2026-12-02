import { USER_ROLES } from "@/types/auth";
import type { UserRole } from "@/types/auth";

export { USER_ROLES };

export const ROLE_LABELS: Record<UserRole, string> = {
  STUDENT: "Student",
  LECTURER: "Wykładowca",
  ADMIN: "Administrator",
};

export const ROLE_BADGE_CLASS: Record<UserRole, string> = {
  STUDENT: "bg-gray-100 text-gray-600",
  LECTURER: "bg-amber-50 text-amber-700",
  ADMIN: "bg-[#E6F0EE] text-[#0F5C4E]",
};

const LECTURER_HORIZON_MONTHS = 6;
const ADMIN_VIEW_HORIZON_MONTHS = 24;

/** Student tylko przegląda; rezerwować mogą wykładowca i admin. */
export function canReserve(role: UserRole | null | undefined): boolean {
  return role === "LECTURER" || role === "ADMIN";
}

/** Na ile miesięcy do przodu można wybierać datę (admin: bez limitu rezerwacji). */
export function bookingHorizonMonths(
  role: UserRole | null | undefined,
): number {
  return role === "ADMIN" ? ADMIN_VIEW_HORIZON_MONTHS : LECTURER_HORIZON_MONTHS;
}

/** Ostatni dzień (YYYY-MM-DD), który można wybrać w kalendarzu. */
export function maxBookingDate(
  role: UserRole | null | undefined,
  today: string,
): string {
  const [year = 1970, month = 1, day = 1] = today.split("-").map(Number);
  const date = new Date(year, month - 1 + bookingHorizonMonths(role), day);
  const pad = (n: number): string => n.toString().padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
