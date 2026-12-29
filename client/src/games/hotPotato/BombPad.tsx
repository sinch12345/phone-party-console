import { useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import type { BombState } from "./BombHost";

export default function BombPad({ socket, state, id, colour }: { socket: Socket; state: BombState; id: string; colour: string }) {
  const [flick, setFlick] = useState(false);
  const last = useRef(0);
  const mine = state.holder === id;
  const pass = () => socket.emit("bomb:pass");

  useEffect(() => {
    if (mine) navigator.vibrate?.([200, 100, 200]);
  }, [mine]);

  useEffect(() => {
    if (!flick) return;
    const read = (e: DeviceMotionEvent) => {
      const g = e.accelerationIncludingGravity;
      if (!g || Math.hypot(g.x ?? 0, g.y ?? 0, g.z ?? 0) < 22 || Date.now() - last.current < 800) return;
      last.current = Date.now();
      socket.emit("bomb:pass");
    };
    window.addEventListener("devicemotion", read);
    return () => window.removeEventListener("devicemotion", read);
  }, [flick, socket]);

  async function enable() {
    const sensor = window.DeviceMotionEvent as any;
    if (!sensor || (sensor.requestPermission && (await sensor.requestPermission()) !== "granted")) return;
    setFlick(true);
  }

  const out = !state.alive.includes(id);
  const message = state.phase === "over" ? `${state.name} wins!` : out ? "You're out!" : mine ? (state.phase === "boom" ? "BOOM!" : "You have the bomb!") : `${state.name} has the bomb`;

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-6 p-6 text-center" style={{ background: mine && state.phase !== "over" ? "#FF3B3B" : colour }}>
      <p className="m-0 w-full rounded-3xl bg-cream p-4 text-3xl font-bold text-ink">{message}</p>
      {mine && state.phase === "live" && (
        <button onClick={pass} className="aspect-square w-full max-w-xs animate-pulse rounded-full bg-lime text-4xl font-bold text-ink">
          Flick or tap to pass
        </button>
      )}
      {!flick && <button onClick={enable} className="rounded-2xl bg-cream px-8 py-4 text-2xl font-bold text-ink">Enable flick</button>}
    </div>
  );
}
