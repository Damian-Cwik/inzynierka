import { ArrowRight, MapPin } from "lucide-react";
import type { ActionCard } from "@/types/dashboard";

interface AiActionCardProps {
  card: ActionCard;
  isBusy?: boolean;
  isApplied?: boolean;
  onCreate: (card: ActionCard) => void;
  /** Zatwierdzenie zmiany lub serii (zapis od razu po kliknięciu). */
  onModify: (card: ActionCard) => void;
}

export function AiActionCard({
  card,
  isBusy = false,
  isApplied = false,
  onCreate,
  onModify,
}: AiActionCardProps) {
  const isModify = card.kind === "modify" && card.previous !== undefined;
  const isSeries = card.kind === "create_series" && (card.slots?.length ?? 0) > 0;

  return (
    <div className="mt-4 w-full rounded-3xl border border-gray-100 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6F0EE]">
          <MapPin className="h-5 w-5 text-[#0F5C4E]" />
        </div>
        <div className="min-w-0">
          <h4 className="text-sm leading-tight font-bold text-gray-900">
            {card.roomSignature} · {card.roomName}
          </h4>
          <p className="mt-0.5 text-xs font-medium text-gray-500">
            {card.roomType}, budynek {card.buildingCode}
          </p>
        </div>
      </div>

      {isModify && card.previous && (
        <p className="mb-1 text-xs font-medium text-gray-400 line-through">
          {card.previous.roomSignature}, {card.previous.date},{" "}
          {card.previous.start}-{card.previous.end}
        </p>
      )}
      {isSeries ? (
        <ul className="mb-2 space-y-1">
          {card.slots?.map((slot) => (
            <li
              key={`${slot.date}-${slot.start}`}
              className="text-sm font-bold text-gray-900"
            >
              {slot.date}, {slot.start}-{slot.end}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-gray-900">
          {isModify && <ArrowRight className="h-4 w-4 text-[#0F5C4E]" />}
          {card.date}, {card.start}-{card.end}
        </p>
      )}
      {card.reason && (
        <p className="mb-4 text-xs leading-relaxed text-gray-500">
          {card.reason}
        </p>
      )}

      <button
        type="button"
        disabled={isBusy || isApplied}
        onClick={() => (isModify || isSeries ? onModify(card) : onCreate(card))}
        className="w-full rounded-full bg-[#0F5C4E] py-3.5 text-sm font-bold text-white shadow-md shadow-[#0F5C4E]/20 transition-colors hover:bg-[#0B443A] disabled:opacity-60"
      >
        {isApplied
          ? isSeries
            ? "Zarezerwowano"
            : "Zmiana zatwierdzona"
          : isSeries
            ? `Zarezerwuj wszystkie (${card.slots?.length ?? 0})`
            : isModify
              ? "Zatwierdź zmianę"
              : "Przejdź do potwierdzenia"}
      </button>
    </div>
  );
}
