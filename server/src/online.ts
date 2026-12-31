import type { Server, Socket } from "socket.io";
import { createRoom, deleteRoom, getRoom, publicPlayers } from "./rooms/rooms.js";
import { startRace } from "./games/race.js"; import { startBomb } from "./games/hotPotato.js";

type State = { inputs: Map<string, { steer: number; pedal: number }>; stop?: () => void; busy: boolean; bomb?: ReturnType<typeof startBomb> };
import { getShake, startShake, stopShake } from "./games/shake.js"; import { getTug, startTug, stopTug } from "./games/tug.js"; import { getDuel, startDuel, stopDuel } from "./games/reaction.js"; const rooms = new Map<string, State>();

export function registerOnline(io: Server, socket: Socket) {
  let code = "";
  let created = false;

  const me = () => getRoom(code)?.players.find((p) => p.socketId === socket.id);
  const isHost = () => getRoom(code)?.players.find((p) => p.connected)?.socketId === socket.id;

  const share = () => { const room = getRoom(code); if (room && rooms.has(code)) io.to(code).emit("room:players", publicPlayers(room)); }; socket.on("disconnect", () => setTimeout(share, 0)); socket.on("online:create", (reply: unknown) => {
    if (typeof reply !== "function" || created) return;
    created = true;
    const room = createRoom("");
    const state: State = { inputs: new Map(), busy: false };
    rooms.set(room.code, state);
    let empty = 0;
    const cleanup = setInterval(() => {
      empty = room.players.some((p) => p.connected) ? 0 : empty + 1;
      if (empty < 5) return;
      clearInterval(cleanup);
      state.stop?.();
      rooms.delete(room.code);
      deleteRoom(room.code);
    }, 60_000);
    reply(room.code);
  });

  socket.on("online:hello", (value: unknown, reply: unknown) => {
    code = String(value);
    const state = rooms.get(code);
    if (typeof reply !== "function" || !state || !me()) return;
    reply({ host: isHost() }); share();
    if (state.stop) socket.emit("game:playing", state.bomb ? "bomb" : getShake(code) ? "shake" : getTug(code) ? "tug" : getDuel(code) ? "duel" : "tilt"); if (state.bomb) socket.emit("bomb:state", state.bomb.state());
  });

  socket.on("online:start", (game: unknown) => {
    const state = rooms.get(code);
    const room = getRoom(code);
    if (!state || !room || !isHost() || state.busy || state.stop || ((game === "bomb" || game === "tug") && room.players.filter((p) => p.connected).length < 2)) return;
    state.busy = true;
    [3, 2, 1, 0, null].forEach((n, i) =>
      setTimeout(() => {
        io.to(room.code).emit("game:countdown", n);
        if (n !== null) return;
        state.busy = false;
        state.inputs.clear();
        if (game === "duel") { io.to(room.code).emit("game:playing", "duel"); startDuel(room, (s) => io.to(room.code).emit("duel:state", s)); state.stop = () => stopDuel(room.code); return; } if (game === "tug") { io.to(room.code).emit("game:playing", "tug"); startTug(room, (s) => io.to(room.code).emit("tug:state", s)); state.stop = () => stopTug(room.code); return; } if (game === "shake") { io.to(room.code).emit("game:playing", "shake"); startShake(room, (s) => io.to(room.code).emit("shake:state", s)); state.stop = () => stopShake(room.code); return; } if (game === "bomb") { io.to(room.code).emit("game:playing", "bomb"); const bomb = startBomb(room, (s) => io.to(room.code).emit("bomb:state", s)); state.bomb = bomb; state.stop = bomb.end; bomb.start(); return; } io.to(room.code).emit("game:playing", "tilt");
        state.stop = startRace(room, state.inputs, (s) => io.to(room.code).volatile.emit("race:state", s));
      }, i * 1000),
    );
  });

  socket.on("online:end", () => {
    const state = rooms.get(code);
    if (!state || !isHost()) return;
    state.stop?.();
    state.stop = undefined; state.bomb = undefined;
    io.to(code).emit("game:playing", "");
  });

  socket.on("bomb:pass", () => { const player = me(); if (player) rooms.get(code)?.bomb?.input(player.id); }); const input = (key: "steer" | "pedal", value: unknown) => {
    const player = me();
    const state = rooms.get(code);
    if (!player || !state || typeof value !== "number" || !Number.isFinite(value)) return;
    const current = state.inputs.get(player.id) ?? { steer: 0, pedal: 0 };
    current[key] = Math.max(-1, Math.min(1, value));
    state.inputs.set(player.id, current);
  };
  socket.on("input:tilt", (v: unknown) => input("steer", v));
  socket.on("input:pedal", (v: unknown) => input("pedal", v));
}





















