import type { Server, Socket } from "socket.io";
import { createRoom, deleteRoom, getRoom } from "./rooms/rooms.js";
import { startRace } from "./games/race.js";

type State = { inputs: Map<string, { steer: number; pedal: number }>; stop?: () => void; busy: boolean };
const rooms = new Map<string, State>();

export function registerOnline(io: Server, socket: Socket) {
  let code = "";
  let created = false;

  const me = () => getRoom(code)?.players.find((p) => p.socketId === socket.id);
  const isHost = () => getRoom(code)?.players.find((p) => p.connected)?.socketId === socket.id;

  socket.on("online:create", (reply: unknown) => {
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
    reply({ host: isHost() });
    if (state.stop) socket.emit("game:playing", "tilt");
  });

  socket.on("online:start", () => {
    const state = rooms.get(code);
    const room = getRoom(code);
    if (!state || !room || !isHost() || state.busy || state.stop) return;
    state.busy = true;
    [3, 2, 1, 0, null].forEach((n, i) =>
      setTimeout(() => {
        io.to(room.code).emit("game:countdown", n);
        if (n !== null) return;
        state.busy = false;
        state.inputs.clear();
        io.to(room.code).emit("game:playing", "tilt");
        state.stop = startRace(room, state.inputs, (s) => io.to(room.code).volatile.emit("race:state", s));
      }, i * 1000),
    );
  });

  socket.on("online:end", () => {
    const state = rooms.get(code);
    if (!state || !isHost()) return;
    state.stop?.();
    state.stop = undefined;
    io.to(code).emit("game:playing", "");
  });

  const input = (key: "steer" | "pedal", value: unknown) => {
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
