import { API_URL, refreshAccessToken } from "@/lib/api";
import { useAuthStore } from "@/stores/useAuthStore";

const RECONNECT_DELAY_MS = 3000;
const TOKEN_SKEW_MS = 10_000;

const wsUrl = (): string => `${API_URL.replace(/^http/, "ws")}/ws`;

function isTokenFresh(token: string | null): token is string {
  if (!token) return false;
  try {
    const payload = JSON.parse(atob(token.split(".")[1] ?? "")) as {
      exp?: number;
    };
    return (payload.exp ?? 0) * 1000 - TOKEN_SKEW_MS > Date.now();
  } catch {
    return false;
  }
}

async function getFreshToken(): Promise<string> {
  const current = useAuthStore.getState().accessToken;
  return isTokenFresh(current) ? current : refreshAccessToken();
}

/**
 * Połączenie WebSocket z serwerem: klient uwierzytelnia się pierwszą wiadomością
 * z access tokenem, a po każdym `rooms.invalidate` (oraz po otwarciu połączenia,
 * powrocie na kartę i odzyskaniu sieci) wywołuje `onInvalidate` - czyli refetch.
 * Reconnect co stałe 3 s. Zwraca funkcję zamykającą połączenie.
 */
export function connectRealtime(onInvalidate: () => void): () => void {
  let socket: WebSocket | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;

  const scheduleReconnect = (): void => {
    if (disposed || timer !== null) return;
    timer = setTimeout(() => {
      timer = null;
      void connect();
    }, RECONNECT_DELAY_MS);
  };

  const connect = async (): Promise<void> => {
    if (disposed) return;
    let token: string;
    try {
      token = await getFreshToken();
    } catch {
      scheduleReconnect();
      return;
    }
    if (disposed) return;

    const ws = new WebSocket(wsUrl());
    socket = ws;

    ws.onopen = () => ws.send(JSON.stringify({ type: "auth", token }));
    ws.onmessage = (event: MessageEvent<string>) => {
      try {
        const message = JSON.parse(event.data) as { type?: string };
        if (message.type === "ready" || message.type === "rooms.invalidate") {
          onInvalidate();
        }
      } catch {
        // ignorujemy nieznane wiadomości
      }
    };
    ws.onclose = () => {
      if (socket === ws) socket = null;
      scheduleReconnect();
    };
    ws.onerror = () => ws.close();
  };

  const handleWake = (): void => {
    if (document.visibilityState === "hidden") return;
    onInvalidate();
    if (socket === null) {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      void connect();
    }
  };

  document.addEventListener("visibilitychange", handleWake);
  window.addEventListener("online", handleWake);
  void connect();

  return () => {
    disposed = true;
    if (timer !== null) clearTimeout(timer);
    document.removeEventListener("visibilitychange", handleWake);
    window.removeEventListener("online", handleWake);
    socket?.close();
  };
}
