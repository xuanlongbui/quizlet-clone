// Local WebSocket -> TCP proxy so the Neon serverless driver can talk to a
// plain Postgres server during offline development.
// Usage: node scripts/ws-proxy.mjs  (env: WS_PROXY_PORT, default 5433)
import net from "node:net";
import { WebSocketServer } from "ws";

const port = Number(process.env.WS_PROXY_PORT ?? 5433);
const wss = new WebSocketServer({ port });

wss.on("connection", (ws, req) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const [host = "localhost", pgPort = "5432"] = (
    url.searchParams.get("address") ?? "localhost:5432"
  ).split(":");

  const socket = net.connect(Number(pgPort), host);

  socket.on("data", (data) => ws.send(data));
  socket.on("close", () => ws.close());
  socket.on("error", () => ws.close());

  ws.on("message", (data) => socket.write(data));
  ws.on("close", () => socket.destroy());
  ws.on("error", () => socket.destroy());
});

console.log(`Postgres WebSocket proxy listening on ws://localhost:${port}`);
