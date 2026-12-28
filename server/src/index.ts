import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { createRoom, removeRoomsOf } from "./rooms/rooms.js";

const PORT = Number(process.env.PORT) || 3000;

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

io.on("connection", (socket) => {
  let lastCreate = 0;

  socket.on("room:create", (reply: unknown) => {
    if (typeof reply !== "function" || Date.now() - lastCreate < 2000) return;
    lastCreate = Date.now();
    removeRoomsOf(socket.id);
    const code = createRoom(socket.id);
    socket.join(code);
    reply(code);
    console.log("Room created:", code);
  });

  socket.on("disconnect", () => removeRoomsOf(socket.id));
});

httpServer.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
