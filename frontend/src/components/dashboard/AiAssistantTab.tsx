import { useRef, useState } from "react";
import type { SubmitEvent } from "react";
import { Send } from "lucide-react";
import { AiActionCard } from "@/components/dashboard/AiActionCard";
import { createBookingSeries, sendAiQuery, updateBooking } from "@/services/bookingApi";
import { formatTime } from "@/hooks/useTimelineBooking";
import type { ActionCard, ChatMessage, Room } from "@/types/dashboard";

interface AiAssistantTabProps {
  selectedRoom: Room | null;
  date: string;
  selectedStart: number;
  duration: number;
  /** Nowa rezerwacja z propozycji: ustawia salę/termin i otwiera potwierdzenie. */
  onApplyCreate: (card: ActionCard) => void;
  /** Po zatwierdzonej zmianie rezerwacji - odświeżenie danych. */
  onChanged: () => void;
  /** Student: asystent tylko odpowiada, bez kart rezerwacji. */
  canReserve?: boolean;
}

const HISTORY_LIMIT = 6;

const GREETING: ChatMessage = {
  id: "msg-0",
  sender: "ai",
  text: "Dzień dobry. Jestem asystentem systemowym. W czym mogę pomóc w zakresie rezerwacji?",
};

export function AiAssistantTab({
  selectedRoom,
  date,
  selectedStart,
  duration,
  onApplyCreate,
  onChanged,
  canReserve = true,
}: AiAssistantTabProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [chatInput, setChatInput] = useState<string>("");
  const [isSending, setIsSending] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [busyCardKey, setBusyCardKey] = useState<string | null>(null);
  const [appliedKeys, setAppliedKeys] = useState<string[]>([]);
  const idCounter = useRef<number>(1);

  const nextId = (): string => {
    const id = `msg-${idCounter.current}`;
    idCounter.current += 1;
    return id;
  };

  const handleSubmit = async (
    e: SubmitEvent<HTMLFormElement>,
  ): Promise<void> => {
    e.preventDefault();
    const query = chatInput.trim();
    if (!query || isSending) return;

    const history = messages
      .filter((m) => m.id !== GREETING.id)
      .slice(-HISTORY_LIMIT)
      .map((m) => ({ sender: m.sender, text: m.text }));

    setMessages((prev) => [
      ...prev,
      { id: nextId(), sender: "user", text: query },
    ]);
    setChatInput("");
    setError(null);
    setIsSending(true);

    try {
      const response = await sendAiQuery({
        query,
        roomId: selectedRoom?.id ?? null,
        date,
        start: formatTime(selectedStart),
        end: formatTime(selectedStart + duration),
        history,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: nextId(),
          sender: "ai",
          text: response.text,
          actionCards: response.actionCards,
        },
      ]);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Asystent jest chwilowo niedostępny.",
      );
    } finally {
      setIsSending(false);
    }
  };

  const cardKey = (msgId: string, index: number): string => `${msgId}:${index}`;

  const handleModify = async (key: string, card: ActionCard): Promise<void> => {
    const isSeries = card.kind === "create_series";
    if (isSeries ? !card.slots?.length : !card.reservationId) return;
    setBusyCardKey(key);
    setError(null);
    try {
      let doneText: string;
      if (isSeries && card.slots) {
        await createBookingSeries({
          roomId: card.roomId,
          title: card.title ?? "Rezerwacja",
          slots: card.slots,
        });
        doneText = `Zarezerwowano ${card.slots.length} terminów w sali ${card.roomSignature}.`;
      } else if (card.reservationId) {
        await updateBooking(card.reservationId, {
          roomId: card.roomId,
          date: card.date,
          start: card.start,
          end: card.end,
        });
        doneText = `Zmieniono rezerwację: ${card.roomSignature}, ${card.date}, ${card.start}-${card.end}.`;
      } else {
        return;
      }
      setAppliedKeys((prev) => [...prev, key]);
      setMessages((prev) => [
        ...prev,
        { id: nextId(), sender: "ai", text: doneText },
      ]);
      onChanged();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Nie udało się zapisać zmian.",
      );
    } finally {
      setBusyCardKey(null);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex-1 space-y-6 overflow-y-auto px-6 py-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}
          >
            <div
              className={`max-w-[85%] px-5 py-3.5 text-[15px] leading-relaxed shadow-sm ${
                msg.sender === "user"
                  ? "rounded-[1.5rem] rounded-br-sm bg-[#0F5C4E] text-white"
                  : "rounded-[1.5rem] rounded-bl-sm bg-[#F7F8FA] text-gray-800"
              }`}
            >
              {msg.text}
            </div>

            {(canReserve ? msg.actionCards : undefined)?.map((card, index) => {
              const key = cardKey(msg.id, index);
              return (
                <AiActionCard
                  key={key}
                  card={card}
                  isBusy={busyCardKey === key}
                  isApplied={appliedKeys.includes(key)}
                  onCreate={onApplyCreate}
                  onModify={(c) => void handleModify(key, c)}
                />
              );
            })}
          </div>
        ))}

        {isSending && (
          <div className="flex flex-col items-start">
            <div className="rounded-[1.5rem] rounded-bl-sm bg-[#F7F8FA] px-5 py-3.5 text-[15px] text-gray-500 shadow-sm">
              Asystent pisze…
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-2xl border border-[#EF4444]/20 bg-[#FFF0E6] p-3 text-xs font-bold text-[#EF4444]">
            {error}
          </div>
        )}
      </div>

      <div className="bg-white p-6 pt-2">
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            disabled={isSending}
            placeholder="Zapytaj asystenta..."
            className="min-w-0 flex-1 rounded-full bg-[#F7F8FA] px-6 py-4 text-sm font-medium text-gray-900 placeholder-gray-400 transition-all focus:ring-2 focus:ring-[#0F5C4E]/20 focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            aria-label="Wyślij"
            disabled={isSending}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#0F5C4E] text-white shadow-sm transition-colors hover:bg-[#0B443A] disabled:opacity-60"
          >
            <Send className="ml-0.5 h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
