import type { Room } from "../rooms/rooms.js";

const GOAL = 60, DURATION = 30_000;
const games = new Map<string, { hit: (id: string) => void; end: () => void }>();

export const getShake = (code: string) => games.get(code);
export function stopShake(code: string) {
  games.get(code)?.end();
  games.delete(code);
}

export function startShake(room: Room, send: (state: object) => void) {
  stopShake(room.code);
  const endsAt = Date.now() + DURATION;
  const scores = room.players.filter((p) => p.connected).map((p) => ({ id: p.id, name: p.name, colour: p.colour, shakes: 0, last: 0 }));
  let winner = "";

  const publish = () => {
    const ranked = [...scores].sort((a, b) => b.shakes - a.shakes || a.last - b.last);
    if (!winner && (Date.now() >= endsAt || ranked[0]?.shakes >= GOAL)) {
      winner = ranked[0]?.id ?? "";
      clearInterval(timer);
    }
    send({
      winner,
      left: Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)),
      scores: ranked.map((s) => ({ id: s.id, name: s.name, colour: s.colour, shakes: s.shakes, progress: Math.round((s.shakes / GOAL) * 100), connected: room.players.some((p) => p.id === s.id && p.connected) })),
    });
  };
  const timer = setInterval(publish, 100);

  games.set(room.code, {
    hit(id) {
      const score = scores.find((s) => s.id === id);
      const now = Date.now();
      if (!score || winner || now > endsAt || score.shakes >= GOAL || now - score.last < 120) return;
      score.shakes++;
      score.last = now;
      if (score.shakes >= GOAL) publish();
    },
    end: () => clearInterval(timer),
  });
}
