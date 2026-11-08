import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { trimTrailingSlash } from "hono/trailing-slash";
import { admin } from "./modules/admin/admin.routes.js";
import { assistant } from "./modules/assistant/assistant.routes.js";
import { auth } from "./modules/auth/auth.routes.js";
import { setupWebSocket } from "./modules/realtime/ws.routes.js";
import { reservations } from "./modules/reservations/reservations.routes.js";
import { rooms } from "./modules/rooms/rooms.routes.js";
import { users } from "./modules/users/users.routes.js";
const app = new Hono().basePath("/api");

app.use(
  "*",
  cors({
    origin: "http://localhost:5173",
    allowMethods: ["POST", "GET", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowHeaders: [
      "Content-Type",
      "Authorization",
      "X-Custom-Header",
      "Upgrade-Insecure-Requests",
    ],
    exposeHeaders: ["Content-Length", "X-Kuma-Revision"],
    maxAge: 600,
    credentials: true,
  }),
);
app.use(logger());
app.use(trimTrailingSlash());

app.route("/auth", auth);
app.route("/users", users);
app.route("/rooms", rooms);
app.route("/reservations", reservations);
app.route("/assistant", assistant);
app.route("/admin", admin);
const injectWebSocket = setupWebSocket(app);

const server = serve(
  {
    fetch: app.fetch,
    port: 3000,
  },
  (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);
  },
);
injectWebSocket(server);
