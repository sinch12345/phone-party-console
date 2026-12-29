import { randomInt } from "node:crypto";
import type { Room } from "../rooms/rooms.js";

export type BombState = { phase: "live" | "boom" | "over"; holder: string; name: string; alive: string[] };

export function startBomb(room: Room, send: (state: BombState) => void) {
  let alive = room.players.filter((p) => p.connected).map((p) => p.id);
  let holder = "";
  let phase: BombState["phase"] = "live";
  let received = 0;
  let timer: NodeJS.Timeout;

  const find = (id: string) => room.players.find((p) => p.id === id);
  const state = (): BombState => ({ phase, holder, name: find(holder)?.name ?? "", alive });
  const publish = () => send(state());

  function round() {
    holder = alive[randomInt(alive.length)];
    phase = "live";
    received = Date.now();
    publish();
    timer = setTimeout(explode, randomInt(10_000, 25_000));
  }

  function explode() {
    phase = "boom";
    publish();
    timer = setTimeout(() => {
      alive = alive.filter((id) => id !== holder);
      if (alive.length > 1) return round();
      phase = "over";
      holder = alive[0] ?? "";
      publish();
    }, 3000);
  }

  return {
    start: round,
    state,
    input(id: string) {
      if (phase !== "live" || id !== holder || Date.now() - received < 700) return;
      const others = alive.filter((other) => other !== holder);
      const online = others.filter((other) => find(other)?.connected);
      const list = online.length ? online : others;
      if (!list.length) return;
      holder = list[randomInt(list.length)];
      received = Date.now();
      publish();
    },
    end: () => clearTimeout(timer),
  };
}
