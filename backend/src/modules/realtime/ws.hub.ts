import type { WSContext } from "hono/ws";

export type ServerEvent = { type: "rooms.invalidate" };

// Hub w pamięci: tylko jedna instancja serwera (świadome ograniczenie).
const clients = new Set<WSContext>();

export function addClient(ws: WSContext): void {
  clients.add(ws);
}

export function removeClient(ws: WSContext): void {
  clients.delete(ws);
}

export function broadcast(event: ServerEvent): void {
  const payload = JSON.stringify(event);
  for (const ws of clients) {
    try {
      ws.send(payload);
    } catch {
      clients.delete(ws);
    }
  }
}

/** Wywołuj dopiero po COMMIT transakcji. */
export const broadcastRoomsInvalidate = (): void =>
  broadcast({ type: "rooms.invalidate" });
