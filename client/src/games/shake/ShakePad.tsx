import { useEffect, useState } from "react";
import type { Socket } from "socket.io-client";
import ShakeFx from "./ShakeFx"; import { useShake } from "./ShakeHost";

export default function ShakePad({ socket, id, host }: { socket: Socket; id: string; host: boolean }) {
  const state = useShake(socket);
  const [sensing, setSensing] = useState(false);
  const rank = state ? state.scores.findIndex((s) => s.id === id) + 1 : 0;
  const me = state?.scores[rank - 1];
  const done = Boolean(state?.winner);

  useEffect(() => {
    let ready = true;
    let last = 0;
    const read = (e: DeviceMotionEvent) => {
      const a = e.acceleration;
      const g = e.accelerationIncludingGravity;
      if (a?.x == null && g?.x == null) return;
      setSensing(true);
      const force = a?.x != null ? Math.hypot(a.x, a.y ?? 0, a.z ?? 0) : Math.abs(Math.hypot(g!.x!, g!.y ?? 0, g!.z ?? 0) - 9.8);
      if (force < 5) ready = true;
      if (done || !ready || force < 12 || Date.now() - last < 180) return;
      ready = false;
      last = Date.now();
      socket.emit("shake:hit");
      navigator.vibrate?.(30);
    };
    window.addEventListener("devicemotion", read);
    return () => window.removeEventListener("devicemotion", read);
  }, [socket, done]);

  const enable = () => (window.DeviceMotionEvent as any)?.requestPermission?.();
  const progress = me?.progress ?? 0;

  return (
    <div className="candy-world fixed inset-0 z-40 flex touch-none flex-col items-center justify-center gap-4 bg-[#F7F3EA] p-5 text-center text-[#FFFDF7]">
      {state && <ShakeFx state={state} shakes={me?.shakes} onAgain={host ? () => { socket.emit("online:end"); socket.emit("online:start", "shake"); } : undefined} />}<h1 className="m-0 text-3xl font-bold">{done ? (state!.winner === id ? "YOU WON!" : "GOOD FIGHT!") : "SHAKE YOUR PHONE!"}</h1>
      <div className="relative grid w-full max-w-64 place-items-center">
        <svg viewBox="0 0 100 100" className="w-full -rotate-90">
          <circle cx="50" cy="50" r="44" fill="none" stroke="#ffffff55" strokeWidth="10" />
          <circle cx="50" cy="50" r="44" fill="none" stroke={progress >= 100 ? "#A8C9A0" : progress > 70 ? "#F6C85F" : "#FF8FD0"} strokeWidth="10" strokeLinecap="round" pathLength={100} strokeDasharray={`${progress} 100`} className="transition-all duration-150" />
        </svg>
        <span className={`absolute text-6xl font-bold ${progress > 70 && !done ? "animate-pulse" : ""}`}>{progress}%</span>
      </div>
      <div className="grid w-full max-w-sm grid-cols-3 gap-2">
        {[["Shakes", me?.shakes ?? 0], [done ? "Final rank" : "Rank", rank ? `#${rank}` : "-"], ["Time", `${state?.left ?? 30}s`]].map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-white p-3 shadow"><p className="m-0 text-2xl font-bold">{value}</p><p className="m-0 text-sm">{label}</p></div>
        ))}
      </div>
      {!sensing && !done && (
        <>
          <button onClick={enable} className="rounded-2xl bg-[#FFD43B] text-[#4B2A7B] px-8 py-4 text-xl font-bold">Enable motion</button>
          <p className="m-0 text-sm">No movement detected yet. Allow motion access in your browser.</p>
        </>
      )}
    </div>
  );
}








