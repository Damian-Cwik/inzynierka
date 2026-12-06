import type { WSContext } from "hono/ws";
import { describe, expect, it, vi } from "vitest";
import {
  addClient,
  broadcast,
  broadcastRoomsInvalidate,
  removeClient,
} from "./ws.hub.js";

const makeClient = (send = vi.fn()) => ({ send }) as unknown as WSContext;

describe("ws.hub", () => {
  it("wysyła zdarzenie do wszystkich podłączonych klientów", () => {
    // Arrange
    const send1 = vi.fn();
    const send2 = vi.fn();
    const c1 = makeClient(send1);
    const c2 = makeClient(send2);
    addClient(c1);
    addClient(c2);

    // Act
    broadcastRoomsInvalidate();

    // Assert
    const payload = JSON.stringify({ type: "rooms.invalidate" });
    expect(send1).toHaveBeenCalledWith(payload);
    expect(send2).toHaveBeenCalledWith(payload);
    removeClient(c1);
    removeClient(c2);
  });

  it("nie wysyła do klienta po jego usunięciu", () => {
    // Arrange
    const send = vi.fn();
    const client = makeClient(send);
    addClient(client);
    removeClient(client);

    // Act
    broadcast({ type: "rooms.invalidate" });

    // Assert
    expect(send).not.toHaveBeenCalled();
  });

  it("usuwa klienta, którego wysyłka rzuca błąd, i nie przerywa pozostałych", () => {
    // Arrange
    const brokenSend = vi.fn(() => {
      throw new Error("zamknięte");
    });
    const okSend = vi.fn();
    const broken = makeClient(brokenSend);
    const ok = makeClient(okSend);
    addClient(broken);
    addClient(ok);

    // Act
    broadcast({ type: "rooms.invalidate" });
    broadcast({ type: "rooms.invalidate" });

    // Assert
    expect(okSend).toHaveBeenCalledTimes(2);
    expect(brokenSend).toHaveBeenCalledTimes(1);
    removeClient(ok);
  });
});
