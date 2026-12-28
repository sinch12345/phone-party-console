import { useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";

export default function TiltPad({ socket, colour }: { socket: Socket; colour: string }) {
  const [enabled, setEnabled] = useState(false);
  const [message, setMessage] = useState("Or hold the arrows to steer.");
  const [reading, setReading] = useState<number | null>(null);
  const tilt = useRef(0);
  const touch = useRef(0);

  useEffect(() => {
    const timer = setInterval(() => socket.emit("input:tilt", touch.current || tilt.current), 50);
    navigator.wakeLock?.request("screen").catch(() => {});
    return () => clearInterval(timer);
  }, [socket]);

  useEffect(() => {
    if (!enabled) return;
    const read = (e: DeviceMotionEvent) => {
      const g = e.accelerationIncludingGravity;
      if (g?.x == null) return;
      const sign = Math.sign((g.y ?? 0) + (g.z ?? 0)) || 1;
      tilt.current = Math.max(-1, Math.min(1, (-g.x * sign) / 5));
      setReading(Math.round(tilt.current * 100));
    };
    window.addEventListener("devicemotion", read);
    return () => window.removeEventListener("devicemotion", read);
  }, [enabled]);

  async function enable() {
    const sensor = window.DeviceMotionEvent as any;
    if (!sensor) return setMessage("No motion sensor. Use the arrows.");
    if (sensor.requestPermission && (await sensor.requestPermission()) !== "granted") {
      return setMessage("Motion was blocked. Use the arrows.");
    }
    setEnabled(true);
    navigator.vibrate?.(80);
    setMessage("Hold your phone upright and tilt it left or right.");
  }

  const arrow = (direction: number, label: string) => (
    <button
      onPointerDown={() => (touch.current = direction)}
      onPointerUp={() => (touch.current = 0)}
      onPointerLeave={() => (touch.current = 0)}
      onPointerCancel={() => (touch.current = 0)}
      className="h-40 flex-1 rounded-3xl bg-cream text-6xl font-bold text-ink active:bg-lime"
    >
      {label}
    </button>
  );

  return (
    <div className="fixed inset-0 z-40 flex touch-none select-none flex-col justify-center gap-6 p-6 text-center" style={{ background: colour }}>
      <button onClick={enable} disabled={enabled} className="rounded-3xl bg-lime py-8 text-3xl font-bold text-ink">
        {enabled ? "Motion on" : "Enable motion"}
      </button>
      <p className="m-0 rounded-2xl bg-cream p-3 text-xl text-ink">{message}</p>
      {enabled && (
        <p className="m-0 rounded-2xl bg-cream p-3 text-3xl font-bold text-ink">
          {reading === null ? "No sensor data yet" : `Tilt: ${reading}`}
        </p>
      )}
      <div className="flex gap-4">
        {arrow(-1, "<")}
        {arrow(1, ">")}
      </div>
    </div>
  );
}
