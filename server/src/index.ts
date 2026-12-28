import { fileURLToPath } from "node:url";
import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { createRoom, deleteRoom, getRoom, joinRoom, publicPlayers, type Player, type Room } from "./rooms/rooms.js";

const PORT = Number(process.env.PORT) || 3000;

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, { maxHttpBufferSize: 10_000 });

app.use(express.static(fileURLToPath(new URL("../../client/dist", import.meta.url))));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

io.on("connection", (socket) => {
  let hosted: Room | undefined;
  let joined: { room: Room; player: Player } | undefined;
  let lastRequest = 0;

  const tooFast = () => {
    if (Date.now() - lastRequest < 1000) return true;
    lastRequest = Date.now();
    return false;
  };
  const sendPlayers = (room: Room) => io.to(room.hostId).emit("room:players", publicPlayers(room));

  socket.on("room:create", (reply: unknown) => {
    if (typeof reply !== "function" || hosted || tooFast()) return;
    hosted = createRoom(socket.id);
    socket.join(hosted.code);
    reply(hosted.code);
  });

  let counting = false;
  socket.on("game:start", () => {
    const room = hosted;
    if (!room || counting || !room.players.some((p) => p.connected)) return;
    counting = true;
    [3, 2, 1, 0, null].forEach((n, i) =>
      setTimeout(() => {
        io.to(room.code).emit("game:countdown", n);
        if (n === null) counting = false;
      }, i * 1000),
    );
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
    sendPlayers(room);
  });

  socket.on("disconnect", () => {
    if (hosted) {
      io.to(hosted.code).emit("room:closed");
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


