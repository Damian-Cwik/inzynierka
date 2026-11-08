import { createNodeWebSocket } from "@hono/node-ws";
import type { Hono } from "hono";
import { verify } from "hono/jwt";
import * as z from "zod";
import { env } from "../../lib/env.js";
import { addClient, removeClient } from "./ws.hub.js";

const authMessageSchema = z.object({
  type: z.literal("auth"),
  token: z.string().min(1),
});

/**
 * Montuje GET /ws. Klient uwierzytelnia się pierwszą wiadomością
 * { type: "auth", token }; dopiero wtedy trafia do huba i dostaje zdarzenia.
 */
export function setupWebSocket(app: Hono) {
  const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app });

  app.get(
    "/ws",
    upgradeWebSocket(() => {
      let authed = false;
      let socket: Parameters<typeof addClient>[0] | null = null;

      return {
        onMessage: async (event, ws) => {
          if (authed) return;
          try {
            const message = authMessageSchema.parse(
              JSON.parse(String(event.data)),
            );
            await verify(message.token, env.JWT_ACCESS_SECRET, "HS256");
            authed = true;
            socket = ws;
            addClient(ws);
            ws.send(JSON.stringify({ type: "ready" }));
          } catch {
            ws.close(4401, "Unauthorized");
          }
        },
        onClose: () => {
          if (socket) removeClient(socket);
        },
        onError: () => {
          if (socket) removeClient(socket);
        },
      };
    }),
  );

  return injectWebSocket;
}
