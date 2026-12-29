import { useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import { view } from "./TiltHost";

type Car = Parameters<typeof view>[3];
type Race = { cars: Car[]; winner: string; paused: boolean };
type Props = { socket: Socket; colour: string; id: string; online: boolean };

export default function TiltPad({ socket, colour, id, online }: Props) {
  const [enabled, setEnabled] = useState(false);
  const tilt = useRef(0);
  const touch = useRef(0); const pedal = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const timer = setInterval(() => { socket.emit("input:tilt", touch.current || tilt.current); socket.emit("input:pedal", pedal.current); }, 50);
    navigator.wakeLock?.request("screen").catch(() => {});
    return () => clearInterval(timer);
  }, [socket]);

  useEffect(() => {
    if (!online) return;
    let race: Race | null = null;
    let received = 0;
    let frame = 0;
    const read = (state: Race) => {
      race = state;
      received = performance.now();
    };
    socket.on("race:state", read);

    function draw(time: number) {
      frame = requestAnimationFrame(draw);
      const canvas = canvasRef.current;
      const c = canvas?.getContext("2d");
      if (!canvas || !c || !race) return;
      if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
        canvas.width = canvas.clientWidth;
        canvas.height = canvas.clientHeight;
      }
      const ahead = race.paused || race.winner ? 0 : Math.max(0, Math.min(0.2, (time - received) / 1000));
      const cars = race.cars.map((o) => ({ ...o, z: o.z + o.speed * ahead }));
      const me = cars.find((o) => o.id === id) ?? cars[0];
      if (!me) return;
      view(c, canvas.width, canvas.height, me, cars, time);

      const behind = cars.filter((o) => o !== me && o.z < me.z - 2).map((o) => o.name);
      const banner = race.winner ? `${race.winner} wins!` : race.paused ? "Paused" : behind.length ? `Behind you: ${behind.join(", ")}` : "";
      if (!banner) return;
      c.font = "700 18px Fredoka, sans-serif";
      c.textAlign = "center";
      c.fillStyle = "#4B2A7B";
      c.fillRect(0, canvas.height * 0.93 - 20, canvas.width, 30);
      c.fillStyle = "#FFFDF7";
      c.fillText(banner, canvas.width / 2, canvas.height * 0.93);
    }
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      socket.off("race:state", read);
    };
  }, [socket, id, online]);

  useEffect(() => {
    if (!enabled) return;
    const read = (e: DeviceMotionEvent) => {
      const g = e.accelerationIncludingGravity;
      if (g?.x == null) return;
      const sign = Math.sign((g.y ?? 0) + (g.z ?? 0)) || 1;
      tilt.current = Math.max(-1, Math.min(1, (-g.x * sign) / 5));
    };
    window.addEventListener("devicemotion", read);
    return () => window.removeEventListener("devicemotion", read);
  }, [enabled]);

  async function enable() {
    const sensor = window.DeviceMotionEvent as any;
    if (!sensor || (sensor.requestPermission && (await sensor.requestPermission()) !== "granted")) return;
    setEnabled(true);
  }

  const arrow = (direction: number, label: string) => (
    <button
      onPointerDown={() => (touch.current = direction)}
      onPointerUp={() => (touch.current = 0)}
      onPointerLeave={() => (touch.current = 0)}
      onPointerCancel={() => (touch.current = 0)}
      className={`${online ? "h-24" : "h-40"} flex-1 rounded-3xl bg-cream text-5xl font-bold text-ink active:bg-lime`}
    >
      {label}
    </button>
  );

  return (
    <div className="fixed inset-0 z-40 flex touch-none select-none flex-col justify-center" style={{ background: colour }}>
      {online && <canvas ref={canvasRef} className="block min-h-0 w-full flex-1" />}
      <div className="flex flex-col gap-3 p-3">
        {!enabled && (
          <button onClick={enable} className="rounded-2xl bg-lime py-4 text-2xl font-bold text-ink">
            Enable motion
          </button>
        )}
        <div className="flex gap-3">
          {[[-1, "BRAKE", "bg-[#FF5C5C]"], [1, "GO", "bg-[#55D6A0]"]].map(([value, label, look]) => (
            <button key={label} onPointerDown={() => (pedal.current = Number(value))} onPointerUp={() => (pedal.current = 0)} onPointerLeave={() => (pedal.current = 0)} onPointerCancel={() => (pedal.current = 0)} onContextMenu={(e) => e.preventDefault()} className={`h-20 flex-1 rounded-3xl text-3xl font-bold text-ink ${look}`}>
              {label}
            </button>
          ))}
        </div>
        <div className="flex gap-3">
          {arrow(-1, "<")}
          {arrow(1, ">")}
        </div>
      </div>
    </div>
  );
}



