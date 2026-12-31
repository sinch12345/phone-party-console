import { randomInt } from "node:crypto";
import type { Room } from "../rooms/rooms.js";

const games = new Map<string, { tap: (id: string, ms: unknown) => void; end: () => void }>();

export const getDuel = (code: string) => games.get(code);
export function stopDuel(code: string) {
  games.get(code)?.end();
  games.delete(code);
}

export function startDuel(room: Room, send: (state: object) => void) {
  stopDuel(room.code);
  const players = room.players.filter((p) => p.connected).map((p) => ({ id: p.id, name: p.name, colour: p.colour, wins: 0, ms: 0, early: false }));
  let phase = "wait", round = 0, greenAt = 0, last = "";
  let timer: NodeJS.Timeout;

  const publish = () => send({ phase, round, last, players });
  function next() {
    if (round >= 5) {
      phase = "over";
      return publish();
    }
    round++;
    phase = "wait";
    players.forEach((p) => Object.assign(p, { ms: 0, early: false }));
    publish();
    timer = setTimeout(() => {
      phase = "go";
      greenAt = Date.now();
      publish();
      timer = setTimeout(result, 3000);
    }, randomInt(2000, 5000));
  }
  function result() {
    clearTimeout(timer);
    const best = players.filter((p) => p.ms).sort((a, b) => a.ms - b.ms)[0];
    if (best) best.wins++;
    last = best ? `${best.name} wins the round: ${best.ms} ms` : "Nobody scored";
    phase = "result";
    publish();
    timer = setTimeout(next, 3000);
  }
  const repeat = setInterval(publish, 500);

  games.set(room.code, {
    tap(id, ms) {
      const p = players.find((o) => o.id === id);
      if (!p || p.early || p.ms) return;
      if (phase === "wait" || (phase === "go" && ms === null)) p.early = true;
      else if (phase === "go" && typeof ms === "number" && ms >= 80 && ms <= Date.now() - greenAt) p.ms = Math.round(ms);
      else return;
      publish();
      const waiting = players.some((o) => !o.early && !o.ms && room.players.some((r) => r.id === o.id && r.connected));
      if (phase === "go" && !waiting) result();
    },
    end: () => {
      clearTimeout(timer);
      clearInterval(repeat);
    },
  });
  next();
}
