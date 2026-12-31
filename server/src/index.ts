import { startBomb } from "./games/hotPotato.js";
import express from "express";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { Server } from "socket.io";
import { createRoom, deleteRoom, getRoom, joinRoom, publicPlayers, type Player, type Room } from "./rooms/rooms.js";

const PORT = Number(process.env.PORT) || 3000;

import { registerOnline } from "./online.js"; import { getShake, startShake, stopShake } from "./games/shake.js"; import { getTug, startTug, stopTug } from "./games/tug.js"; import { getDuel, startDuel, stopDuel } from "./games/reaction.js"; const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, { maxHttpBufferSize: 10_000 });
const counting = new Set<string>();
const playing = new Map<string, string>(); const modes = new Map<string, string>(); const bombs = new Map<string, ReturnType<typeof startBomb>>();

app.use(express.static(fileURLToPath(new URL("../../client/dist", import.meta.url))));
app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

io.on("connection", (socket) => { registerOnline(io, socket);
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
  const setPlaying = (code: string, value: string) => { bombs.get(code)?.end(); bombs.delete(code); stopShake(code); stopTug(code); stopDuel(code);
    if (value) playing.set(code, value);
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
    reply({ id: player.id, token: player.token, name: player.name, colour: player.colour });
    socket.emit("room:mode", modes.get(room.code) ?? "party"); socket.emit("game:playing", playing.get(room.code) ?? ""); const bomb = bombs.get(room.code); if (bomb) socket.emit("bomb:state", bomb.state());
    sendPlayers(room);
  });

  socket.on("race:state", (state: unknown) => { if (hosted && playing.get(hosted.code) === "tilt") socket.to(hosted.code).volatile.emit("race:state", state); }); socket.on("room:mode", (mode: unknown) => { if (!hosted) return; const value = mode === "online" ? "online" : "party"; modes.set(hosted.code, value); io.to(hosted.code).emit("room:mode", value); }); socket.on("duel:tap", (ms: unknown) => { if (joined) getDuel(joined.room.code)?.tap(joined.player.id, ms); }); socket.on("tug:pull", () => { if (joined) getTug(joined.room.code)?.pull(joined.player.id); }); socket.on("shake:hit", () => { if (joined) getShake(joined.room.code)?.hit(joined.player.id); }); socket.on("bomb:pass", () => { if (joined) bombs.get(joined.room.code)?.input(joined.player.id); }); socket.on("game:start", (choice: unknown) => { const game = choice === "bomb" || choice === "shake" || choice === "tug" || choice === "duel" ? choice : "tilt";
    const room = hosted;
    if (!room || counting.has(room.code) || playing.has(room.code) || room.players.filter((p) => p.connected).length < (game === "bomb" || game === "tug" ? 2 : 1)) return;
    counting.add(room.code);
    [3, 2, 1, 0, null].forEach((n, i) =>
      setTimeout(() => {
        io.to(room.code).emit("game:countdown", n);
        if (n !== null) return;
        counting.delete(room.code);
        if (!getRoom(room.code)) return; setPlaying(room.code, game); if (game === "duel") startDuel(room, (s) => io.to(room.code).emit("duel:state", s)); if (game === "tug") startTug(room, (s) => io.to(room.code).emit("tug:state", s)); if (game === "shake") startShake(room, (s) => io.to(room.code).emit("shake:state", s)); if (game === "bomb") { const bomb = startBomb(room, (s) => io.to(room.code).emit("bomb:state", s)); bombs.set(room.code, bomb); bomb.start(); }
      }, i * 1000),
    );
  });

  let lastPedal = 0; socket.on("input:pedal", (v: unknown) => { if (!joined || Date.now() - lastPedal < 30 || (v !== 1 && v !== 0 && v !== -1)) return; lastPedal = Date.now(); io.to(joined.room.hostId).emit("game:pedal", { id: joined.player.id, pedal: v }); }); socket.on("game:end", () => {
    if (hosted) setPlaying(hosted.code, "");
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
      setPlaying(hosted.code, "");
      modes.delete(hosted.code); deleteRoom(hosted.code);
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






















