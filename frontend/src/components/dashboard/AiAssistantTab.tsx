import { useRef, useState } from "react";
import type { SubmitEvent } from "react";
import { MapPin, Send } from "lucide-react";
import { sendAiQuery } from "@/services/bookingApi";
import { formatTime } from "@/hooks/useTimelineBooking";
import type { ChatMessage, Room } from "@/types/dashboard";

interface AiAssistantTabProps {
  selectedRoom: Room | null;
  date: string;
  selectedStart: number;
  duration: number;
  onConfirm: () => void;
}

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
  onConfirm,
}: AiAssistantTabProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [chatInput, setChatInput] = useState<string>("");
  const [isSending, setIsSending] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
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
      });
      setMessages((prev) => [
        ...prev,
        {
          id: nextId(),
          sender: "ai",
          text: response.text,
          actionCard: response.actionCard,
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

            {msg.actionCard && (
              <div className="mt-4 w-full rounded-3xl border border-gray-100 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6F0EE]">
                    <MapPin className="h-5 w-5 text-[#0F5C4E]" />
                  </div>
                  <div>
                    <h4 className="text-sm leading-tight font-bold text-gray-900">
                      {msg.actionCard.room}
                    </h4>
                    <p className="mt-0.5 text-xs font-medium text-gray-500">
                      {msg.actionCard.date}, {msg.actionCard.time}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onConfirm}
                  className="w-full rounded-full bg-[#0F5C4E] py-3.5 text-sm font-bold text-white shadow-md shadow-[#0F5C4E]/20 transition-colors hover:bg-[#0B443A]"
                >
                  Przejdź do potwierdzenia
                </button>
              </div>
            )}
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
