import { createSound, toggleMute } from "./sound";
import { useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";

type Racer = { id: string; name: string; colour: string };
type Car = Racer & { x: number; z: number; speed: number; boost: number; coins: number };
type Ctx = CanvasRenderingContext2D;

const LAP = 400, LAPS = 3, DRAW = 60;
const BENDS = [0, 1, 0, -1, -1, 0, 1, 1, 0, -1];
const CANDY = ["#FF5FA2", "#FFD43B", "#55D6A0", "#72DDF7", "#FF914D", "#B69CFF"];
const curve = (z: number) => BENDS[Math.floor((z % LAP) / 40)] * 0.012;

function circle(c: Ctx, x: number, y: number, r: number, fill: string) {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  c.fill();
}
function shape(c: Ctx, fill: string, p: number[]) {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.fill();
}
function text(c: Ctx, value: string, x: number, y: number, size: number) {
  c.font = `700 ${size}px Fredoka, sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineWidth = size / 5;
  c.strokeStyle = "#4B2A7B";
  c.strokeText(value, x, y);
  c.fillStyle = "#FFFDF7";
  c.fillText(value, x, y);
}

function scenery(c: Ctx, kind: number, x: number, y: number, s: number) {
  const colour = CANDY[kind % CANDY.length];
  const type = kind % 4;
  if (type === 0) {
    c.fillStyle = "#fff";
    c.fillRect(x - s * 0.05, y - s, s * 0.1, s);
    [0.45, 0.33, 0.21, 0.09].forEach((r, i) => circle(c, x, y - s * 1.3, s * r, i % 2 ? "#fff" : colour));
  } else if (type === 1) {
    c.lineWidth = s * 0.18;
    for (const [stroke, dash] of [["#fff", []], ["#FF4F6D", [s * 0.18, s * 0.18]]] as const) {
      c.strokeStyle = stroke;
      c.setLineDash([...dash]);
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x, y - s * 1.3);
      c.arc(x + s * 0.3, y - s * 1.3, s * 0.3, Math.PI, 0);
      c.stroke();
    }
    c.setLineDash([]);
  } else if (type === 2) {
    c.fillStyle = "#8A4B6B";
    c.fillRect(x - s * 0.08, y - s * 0.8, s * 0.16, s * 0.8);
    [[0, -1.3, 0.55], [-0.4, -0.95, 0.4], [0.4, -0.95, 0.4]].forEach(([a, b, r]) => circle(c, x + a * s, y + b * s, r * s, kind % 8 < 4 ? "#F27AC4" : "#8FA8FF"));
  } else {
    c.fillStyle = colour;
    c.beginPath();
    c.ellipse(x, y, s * 0.55, s * 0.75, 0, Math.PI, 0);
    c.fill();
    circle(c, x - s * 0.18, y - s * 0.45, s * 0.1, "rgba(255,255,255,.7)");
  }
}

function kart(c: Ctx, x: number, y: number, s: number, colour: string, turn: number, boosting: boolean) {
  c.save();
  c.translate(x, y);
  c.rotate(turn * 0.12);
  circle(c, 0, 0, s * 0.3, "rgba(60,20,90,.2)");
  if (boosting) [-0.25, 0.25].forEach((a) => shape(c, "#FFD43B", [(a - 0.1) * s, -s * 0.1, (a + 0.1) * s, -s * 0.1, a * s, s * (0.35 + Math.random() * 0.2)]));
  c.fillStyle = "#2B1B3F";
  [-0.55, 0.33].forEach((a) => { c.beginPath(); c.roundRect(a * s, -s * 0.34, s * 0.22, s * 0.38, s * 0.08); c.fill(); });
  c.fillStyle = colour;
  c.beginPath();
  c.roundRect(-s * 0.38, -s * 0.42, s * 0.76, s * 0.34, s * 0.14);
  c.fill();
  circle(c, 0, -s * 0.55, s * 0.17, "#FFD43B");
  circle(c, 0, -s * 0.72, s * 0.13, colour);
  c.restore();
}

export function view(c: Ctx, w: number, h: number, car: Car, cars: Car[], time: number) {
  const hor = h * 0.4, u = Math.min(w, h * 1.6) / 100;
  const sky = c.createLinearGradient(0, 0, 0, hor);
  sky.addColorStop(0, "#9B7BEA");
  sky.addColorStop(1, "#F7B8E4");
  c.fillStyle = sky;
  c.fillRect(0, 0, w, hor);
  c.fillStyle = "#CDB6F5";
  c.fillRect(0, hor, w, h - hor);
  for (let i = 0; i < 9; i++) circle(c, (i * w) / 8, hor, u * (7 + (i % 3) * 3), i % 2 ? "#C79AEC" : "#DFA6E6");

  const fx = w * 0.83, fy = hor - u * 13, fr = u * 12;
  c.strokeStyle = "#FF6FB5";
  c.lineWidth = u * 0.7;
  c.beginPath();
  c.arc(fx, fy, fr, 0, Math.PI * 2);
  c.stroke();
  for (let i = 0; i < 8; i++) {
    const a = time / 3000 + (i * Math.PI) / 4;
    const px = fx + Math.cos(a) * fr, py = fy + Math.sin(a) * fr;
    c.beginPath();
    c.moveTo(fx, fy);
    c.lineTo(px, py);
    c.stroke();
    circle(c, px, py, u * 2, CANDY[i % 6]);
  }

  const camZ = car.z - 3, base = Math.floor(camZ), frac = camZ - base;
  const off: number[] = [];
  let x = 0, dx = -curve(base + LAP) * frac;
  for (let i = 0; i <= DRAW; i++) { off[i] = x; x += dx; dx += curve(base + i + LAP); }
  const project = (i: number, lane: number, d: number) => {
    const half = (w * 0.34 * 3) / d;
    return { x: w / 2 + (off[i] + lane - car.x) * half, y: hor + (h * 0.44 * 3) / d, half };
  };

  for (let i = DRAW - 1; i >= 0; i--) {
    const d = i - frac, seg = base + i + LAP;
    if (d < 0.7) continue;
    const a = project(i, 0, d), b = project(i + 1, 0, d + 1);
    const band = (scale: number, fill: string) => shape(c, fill, [a.x - a.half * scale, a.y, a.x + a.half * scale, a.y, b.x + b.half * scale, b.y, b.x - b.half * scale, b.y]);
    band(1.18, seg % 4 < 2 ? "#FF4F6D" : "#FFFDF7");
    band(1, seg % 4 < 2 ? "#B7AEDB" : "#C2B9E4");
    if (seg % 6 < 3) band(0.02, "#FFFDF7");
    if (seg % LAP < 2) band(1, seg % 2 ? "#FFD43B" : "#4B2A7B");
    if (seg % 3 === 0) [-1, 1].forEach((side) => {
      const p = project(i, side * (1.6 + (seg % 5) * 0.2), d);
      scenery(c, seg + (side > 0 ? 1 : 0), p.x, p.y, p.half * 0.45);
    });
    if (seg % 37 === 0 || seg % 93 === 0) {
      const p = project(i, Math.sin(seg) * 0.6, d);
      const boost = seg % 93 === 0;
      circle(c, p.x, p.y - p.half * 0.2, p.half * 0.11, boost ? "#72DDF7" : "#FFD43B");
      text(c, boost ? "\u26A1" : "$", p.x, p.y - p.half * 0.2, p.half * 0.13);
    }
    cars.forEach((o) => {
      const od = o.z - camZ;
      if (o === car || od < 1 || Math.floor(o.z) !== base + i) return;
      const p = project(i, o.x, od);
      kart(c, p.x, p.y, p.half * 0.42, o.colour, 0, o.boost > 0); text(c, o.name, p.x, p.y - p.half * 0.45, Math.max(10, p.half * 0.12));
    });
  }
  kart(c, w / 2, h * 0.84, w * 0.34 * 0.45, car.colour, Math.max(-1, Math.min(1, curve(car.z) * 60)), car.boost > 0);

  const rank = 1 + cars.filter((o) => o.z > car.z).length;
  circle(c, u * 8, u * 8, u * 6, "#2FB8C6");
  text(c, `#${rank}`, u * 8, u * 8, u * 5);
  c.fillStyle = "#FF914D";
  c.fillRect(u * 18, u * 7, w - u * 45, u * 1.6);
  cars.forEach((o) => circle(c, u * 18 + (w - u * 45) * Math.min(1, o.z / (LAP * LAPS)), u * 7.8, u * 2, o.colour));
  text(c, `Lap ${Math.min(LAPS, Math.floor(car.z / LAP) + 1)}/${LAPS}`, w - u * 13, u * 6, u * 4);
  text(c, `$ ${car.coins}`, w - u * 13, u * 12, u * 4);
  text(c, car.name, w / 2, u * 14, u * 4);
  c.fillStyle = "#4B2A7B";
  c.fillRect(u * 4, h - u * 30, u * 5, u * 22);
  c.fillStyle = "#72DDF7";
  const fill = (car.boost / 2.5) * u * 21;
  c.fillRect(u * 4.5, h - u * 8.5 - fill, u * 4, fill);
  circle(c, u * 8, h - u * 8, u * 6, "#2FB8C6");
  text(c, "\u26A1", u * 8, h - u * 8, u * 6);
  const sx = w - u * 11, sy = h - u * 11, a = Math.PI * (0.75 + (car.speed / 30) * 1.5);
  circle(c, sx, sy, u * 9, "#FF4F6D");
  circle(c, sx, sy, u * 7.5, "#FFFDF7");
  c.strokeStyle = "#4B2A7B";
  c.lineWidth = u;
  c.beginPath();
  c.moveTo(sx, sy);
  c.lineTo(sx + Math.cos(a) * u * 6, sy + Math.sin(a) * u * 6);
  c.stroke();
  text(c, `${Math.round(car.speed * 6)}`, sx, sy + u * 4, u * 3);
}

export default function TiltHost({ socket, players }: { socket: Socket; players: Racer[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const roster = useRef(players); const paused = useRef(false); const [isPaused, setPaused] = useState(false); const [round, setRound] = useState(0);

  useEffect(() => {
    const canvas = ref.current!, c = canvas.getContext("2d")!;
    const steer: Record<string, number> = {};
    const read = (d: { id: string; steer: number }) => (steer[d.id] = d.steer);
    socket.on("game:input", read); const pedal: Record<string, number> = {}; socket.on("game:pedal", (d: { id: string; pedal: number }) => (pedal[d.id] = d.pedal));
    const n = roster.current.length;
    const cars: Car[] = roster.current.map((p, i) => ({ ...p, x: n > 1 ? -0.6 + (1.2 * i) / (n - 1) : 0, z: 0, speed: 0, boost: 0, coins: 0 }));
    let winner = "", last = performance.now(), frame = 0; const sound = createSound(); let sent = 0;

    function loop(time: number) {
      const dt = Math.max(0, Math.min(0.05, (time - last) / 1000));
      last = time;
      if (!winner && !paused.current) for (const car of cars) {
        const target = pedal[car.id] !== 1 ? 0 : Math.abs(car.x) > 1.1 ? 10 : car.boost > 0 ? 30 : 22;
        car.speed += (target - car.speed) * Math.min(1, dt * (pedal[car.id] === -1 ? 6 : 2));
        car.boost = Math.max(0, car.boost - dt);
        const bend = (curve(car.z) / 0.012) * 0.55 * (car.speed / 22);
        car.x = Math.max(-1.8, Math.min(1.8, car.x + ((steer[car.id] ?? 0) * 1.8 * Math.min(1, car.speed / 10) - bend) * dt));
        const before = car.z;
        car.z += car.speed * dt;
        for (let seg = Math.floor(before) + 1; seg <= car.z; seg++) {
          if (Math.abs(car.x - Math.sin(seg + LAP) * 0.6) > 0.35) continue;
          if ((seg + LAP) % 93 === 0) { car.boost = 2.5; sound.boost(); }
          else if ((seg + LAP) % 37 === 0) { car.coins++; sound.coin(); }
        }
        if (Math.floor(before / LAP) < Math.floor(car.z / LAP) && car.z < LAP * LAPS) sound.lap(); if (car.z >= LAP * LAPS && !winner) { winner = car.name; sound.win(); }
      }
      sound.engine(cars.reduce((s, o) => s + o.speed, 0) / (n || 1), cars.reduce((s, o) => s + o.z, 0)); if (time - sent > 66) { sent = time; socket.volatile.emit("race:state", { cars, winner, paused: paused.current }); } if (canvas.width !== innerWidth || canvas.height !== innerHeight) {
        canvas.width = innerWidth;
        canvas.height = innerHeight;
      }
      const cols = Math.ceil(Math.sqrt(n)) || 1, rows = Math.ceil(n / cols) || 1;
      const w = canvas.width / cols, h = canvas.height / rows;
      c.clearRect(0, 0, canvas.width, canvas.height);
      cars.forEach((car, i) => {
        c.save();
        c.translate((i % cols) * w, Math.floor(i / cols) * h);
        c.beginPath();
        c.rect(0, 0, w, h);
        c.clip();
        view(c, w, h, car, cars, time);
        c.restore();
      });
      if (winner) {
        for (let i = 0; i < 120; i++) circle(c, (i * 97) % canvas.width, (time / 4 + i * 53) % canvas.height, 7, CANDY[i % 6]);
        text(c, `${winner} wins!`, canvas.width / 2, canvas.height / 2, canvas.width / 12);
      }
      frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame); sound.close();
      socket.off("game:input", read); socket.off("game:pedal");
    };
  }, [socket, round]);

  return (
    <div className="fixed inset-0 z-40">
      <canvas ref={ref} className="block h-full w-full" />
      <button onClick={() => { paused.current = !paused.current; setPaused(paused.current); }} className="absolute bottom-3 left-1/2 -translate-x-[220%] rounded-xl bg-[#FFFDF7] px-5 py-2 text-xl font-bold text-[#3454D1]">
        {isPaused ? "Resume" : "Pause"}
      </button>
      <button onClick={() => { paused.current = false; setPaused(false); setRound(round + 1); }} className="absolute bottom-3 left-1/2 translate-x-[75%] rounded-xl bg-[#55D6A0] px-5 py-2 text-xl font-bold text-[#20233D]">
        Race again
      </button>
      <button onClick={(e) => (e.currentTarget.textContent = toggleMute() ? "Sound off" : "Sound on")} className="absolute right-3 top-1/2 rounded-xl bg-[#FFFDF7] px-4 py-2 font-bold text-[#3454D1]">
        Sound on
      </button>
      <button onClick={() => socket.emit("game:end")} className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-xl bg-[#FFD43B] px-6 py-2 text-xl font-bold text-[#3454D1]">
        End race
      </button>
    </div>
  );
}








