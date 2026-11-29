import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

export const fieldClass =
  "w-full rounded-2xl border border-gray-100 bg-[#F7F8FA] px-4 py-2.5 text-sm font-medium text-gray-900 outline-none transition-colors focus:border-[#0F5C4E]/40 focus:bg-white disabled:opacity-60";

/** Jak `fieldClass`, ale z własną strzałką i odstępem od prawej krawędzi. */
export const selectClass = `${fieldClass} select-chevron appearance-none pr-11`;

export const primaryButtonClass =
  "rounded-full bg-[#0F5C4E] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#0c4a3f] disabled:opacity-50";

export const secondaryButtonClass =
  "rounded-full border border-gray-100 bg-white px-5 py-2.5 text-sm font-bold text-gray-600 transition-colors hover:bg-[#F4F9F8] hover:text-[#0F5C4E] disabled:opacity-50";

export const dangerButtonClass =
  "rounded-full bg-red-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-red-700 disabled:opacity-50";

interface AdminModalProps {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
}

export function AdminModal({
  title,
  description,
  onClose,
  children,
}: AdminModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/40 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[90dvh] w-full max-w-[460px] flex-col gap-4 overflow-y-auto rounded-[2rem] bg-white p-6 shadow-[0_20px_60px_rgb(0,0,0,0.1)] sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold text-gray-900">{title}</h3>
            {description && (
              <p className="mt-1 text-sm text-gray-500">{description}</p>
            )}
          </div>
          <button
            type="button"
            aria-label="Zamknij"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F7F8FA] text-gray-400 transition-colors hover:text-gray-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  isBusy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  isBusy,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <AdminModal title={title} description={message} onClose={onClose}>
      <div className="flex justify-end gap-2">
        <button
          type="button"
          className={secondaryButtonClass}
          disabled={isBusy}
          onClick={onClose}
        >
          Anuluj
        </button>
        <button
          type="button"
          className={dangerButtonClass}
          disabled={isBusy}
          onClick={onConfirm}
        >
          {confirmLabel}
        </button>
      </div>
    </AdminModal>
  );
}

interface PaginationProps {
  total: number;
  limit: number;
  offset: number;
  onChange: (offset: number) => void;
}

export function Pagination({
  total,
  limit,
  offset,
  onChange,
}: PaginationProps) {
  const from = total === 0 ? 0 : offset + 1;
  const to = Math.min(offset + limit, total);

  return (
    <div className="flex items-center justify-between gap-3 text-sm font-medium text-gray-500">
      <span>
        {from}-{to} z {total}
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          aria-label="Poprzednia strona"
          disabled={offset === 0}
          onClick={() => onChange(Math.max(0, offset - limit))}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-100 bg-white disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Następna strona"
          disabled={offset + limit >= total}
          onClick={() => onChange(offset + limit)}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-100 bg-white disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-bold tracking-wider text-gray-500 uppercase">
        {label}
      </span>
      {children}
    </label>
  );
}

interface AdminCardProps {
  title: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function AdminCard({
  title,
  action,
  className = "",
  children,
}: AdminCardProps) {
  return (
    <section
      className={`flex min-w-0 flex-col gap-4 rounded-3xl bg-[#F7F8FA] p-5 ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold tracking-wider text-gray-500 uppercase">
          {title}
        </h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export function EmptyHint({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-2xl bg-white p-4 text-center text-xs font-bold text-gray-500">
      {children}
    </p>
  );
}
