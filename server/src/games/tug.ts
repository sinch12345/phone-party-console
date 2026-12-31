import type { Room } from "../rooms/rooms.js";

const games = new Map<string, { pull: (id: string) => void; end: () => void }>();

export const getTug = (code: string) => games.get(code);
export function stopTug(code: string) {
  games.get(code)?.end();
  games.delete(code);
}

export function startTug(room: Room, send: (state: object) => void) {
  stopTug(room.code);
  const endsAt = Date.now() + 30_000;
  const players = room.players.filter((p) => p.connected).map((p, i) => ({ id: p.id, name: p.name, colour: p.colour, team: i % 2 ? "B" : "A" }));
  const last = new Map<string, number>();
  let rope = 0;
  let winner = "";

  const publish = () => {
    if (!winner && (Math.abs(rope) >= 100 || Date.now() >= endsAt)) {
      winner = rope < 0 ? "A" : rope > 0 ? "B" : "draw";
      clearInterval(timer);
    }
    send({ rope, winner, players, left: Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)) });
  };
  const timer = setInterval(publish, 100);

  games.set(room.code, {
    pull(id) {
      const player = players.find((p) => p.id === id);
      const now = Date.now();
      if (!player || winner || now - (last.get(id) ?? 0) < 70) return;
      last.set(id, now);
      const size = players.filter((p) => p.team === player.team).length;
      rope += ((player.team === "A" ? -1 : 1) * 3) / size;
      if (Math.abs(rope) >= 100) publish();
    },
    end: () => clearInterval(timer),
  });
}
