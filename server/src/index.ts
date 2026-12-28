import express from "express";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { Server } from "socket.io";
import { createRoom, deleteRoom, getRoom, joinRoom, publicPlayers, type Player, type Room } from "./rooms/rooms.js";

const PORT = Number(process.env.PORT) || 3000;

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, { maxHttpBufferSize: 10_000 });
const counting = new Set<string>();
const playing = new Set<string>();

app.use(express.static(fileURLToPath(new URL("../../client/dist", import.meta.url))));
app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

io.on("connection", (socket) => {
  let hosted: Room | undefined;
  let joined: { room: Room; player: Player } | undefined;
  let lastRequest = 0;
  let lastInput = 0;

  const tooFast = () => {
    if (Date.now() - lastRequest < 1000) return true;
    lastRequest = Date.now();
    return false;
  };
  const sendPlayers = (room: Room) => io.to(room.hostId).emit("room:players", publicPlayers(room));
  const setPlaying = (code: string, value: boolean) => {
    if (value) playing.add(code);
    else playing.delete(code);
    io.to(code).emit("game:playing", value);
  };

  socket.on("room:create", (reply: unknown) => {
    if (typeof reply !== "function" || hosted || tooFast()) return;
    hosted = createRoom(socket.id);
    socket.join(hosted.code);
    reply(hosted.code);
  });

  socket.on("player:join", (data: any, reply: unknown) => {
    if (typeof reply !== "function") return;
    if (joined || tooFast()) return reply({ error: "Wait a second and try again." });
    const room = getRoom(String(data?.code ?? "").toUpperCase());
    if (!room) return reply({ error: "Room not found. Scan the QR code again." });
    const name = String(data?.name ?? "").trim().slice(0, 12);
    const player = joinRoom(room, socket.id, name, String(data?.colour), data?.token);
    if (!player) return reply({ error: "Enter a name. A room holds 8 players." });
    joined = { room, player };
    socket.join(room.code);
    reply({ token: player.token, name: player.name, colour: player.colour });
    socket.emit("game:playing", playing.has(room.code));
    sendPlayers(room);
  });

  socket.on("game:start", () => {
    const room = hosted;
    if (!room || counting.has(room.code) || playing.has(room.code) || !room.players.some((p) => p.connected)) return;
    counting.add(room.code);
    [3, 2, 1, 0, null].forEach((n, i) =>
      setTimeout(() => {
        io.to(room.code).emit("game:countdown", n);
        if (n !== null) return;
        counting.delete(room.code);
        if (getRoom(room.code)) setPlaying(room.code, true);
      }, i * 1000),
    );
  });

  socket.on("game:end", () => {
    if (hosted) setPlaying(hosted.code, false);
  });

  socket.on("input:tilt", (value: unknown) => {
    if (!joined || !playing.has(joined.room.code)) return;
    if (typeof value !== "number" || !Number.isFinite(value) || Date.now() - lastInput < 30) return;
    lastInput = Date.now();
    const steer = Math.max(-1, Math.min(1, value));
    io.to(joined.room.hostId).emit("game:input", { id: joined.player.id, steer });
  });

  socket.on("disconnect", () => {
    if (hosted) {
      io.to(hosted.code).emit("room:closed");
      playing.delete(hosted.code);
      deleteRoom(hosted.code);
    }
    if (joined && joined.player.socketId === socket.id) {
      joined.player.connected = false;
      sendPlayers(joined.room);
    }
  });
});

httpServer.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
