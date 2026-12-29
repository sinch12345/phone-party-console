import type { Room } from "../rooms/rooms.js";

const BENDS = [0, 1, 0, -1, -1, 0, 1, 1, 0, -1];
const curve = (z: number) => BENDS[Math.floor((z % 400) / 40)] * 0.012;

export function startRace(room: Room, inputs: Map<string, { steer: number; pedal: number }>, send: (state: object) => void) {
  const list = room.players.filter((p) => p.connected);
  const cars = list.map((p, i) => ({ id: p.id, name: p.name, colour: p.colour, x: list.length > 1 ? -0.6 + (1.2 * i) / (list.length - 1) : 0, z: 0, speed: 0, boost: 0, coins: 0 }));
  let winner = "";
  const timer = setInterval(() => {
    const dt = 0.05;
    if (!winner) for (const car of cars) {
      const { steer = 0, pedal = 0 } = inputs.get(car.id) ?? {};
      const target = pedal !== 1 ? 0 : Math.abs(car.x) > 1.1 ? 10 : car.boost > 0 ? 30 : 22;
      car.speed += (target - car.speed) * Math.min(1, dt * (pedal === -1 ? 6 : 2));
      car.boost = Math.max(0, car.boost - dt);
      const bend = (curve(car.z) / 0.012) * 0.55 * (car.speed / 22);
      car.x = Math.max(-1.8, Math.min(1.8, car.x + (steer * 1.8 * Math.min(1, car.speed / 10) - bend) * dt));
      const before = car.z;
      car.z += car.speed * dt;
      for (let seg = Math.floor(before) + 1; seg <= car.z; seg++) {
        if (Math.abs(car.x - Math.sin(seg + 400) * 0.6) > 0.35) continue;
        if ((seg + 400) % 93 === 0) car.boost = 2.5;
        else if ((seg + 400) % 37 === 0) car.coins++;
      }
      if (car.z >= 1200 && !winner) winner = car.name;
    }
    send({ cars, winner, paused: false });
  }, 50);
  return () => clearInterval(timer);
}
