import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { Socket } from "socket.io-client";
import type { BombState } from "./BombHost";

import Mascot from "./Mascot"; import Arena, { type Friend } from "./Arena"; export default function BombPad({ socket, state, id, colour, players }: { players: Friend[]; socket: Socket; state: BombState; id: string; colour: string }) {
  const [flick, setFlick] = useState(false);
  const last = useRef(0);
  const place = useRef(0);
  const out = !state.alive.includes(id);
  const over = state.phase === "over";
  const won = over && state.holder === id;
  const mine = state.holder === id && !over && !out;
  const boom = mine && state.phase === "boom";

  if (!out) place.current = 0;
  else if (!place.current) place.current = state.alive.length + 1;

  useEffect(() => {
    if (mine) navigator.vibrate?.(boom ? 800 : [200, 100, 200]);
  }, [mine, boom]);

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

  let icon = "\u{1F605}", title = "PHEW! YOU'RE SAFE!", text = `${state.name} has the bomb. Stay alert!`, back = "#2E9E72";
  if (mine) [icon, title, text, back] = ["\u{1F4A3}", "OH NO! YOU GOT IT!", "Flick your phone to pass!", "#FF3B3B"];
  if (boom) [icon, title, text] = ["\u{1F4A5}", "BOOM!", "You're out!"];
  if (out) [icon, title, text, back] = ["\u{1F480}", "BOOOOM! You got caught!", `You placed #${place.current}. ${state.name} has the bomb.`, "#2A0A3D"];
  if (over) [icon, title, text, back] = won
    ? ["\u{1F3C6}", "BOMB SURVIVOR!", "You're the winner!", "#5A9E00"]
    : ["\u{1F389}", `${state.name} wins!`, "Waiting for the host to start again.", colour];

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-5 p-6 text-center text-cream" style={{ background: back }}>
      {players.length > 0 && !over && <Arena players={players} state={state} />}<motion.div key={icon} initial={{ scale: 0.2 }} animate={{ scale: boom ? 1.8 : 1, rotate: mine && !boom ? [-12, 12, -12] : 0 }} transition={{ rotate: { repeat: Infinity, duration: 0.35 } }} className="text-[9rem] leading-none">{!over && !players.length && <Mascot mood={out || boom ? "boom" : mine ? "scared" : "happy"} size={220} />}<span hidden={!over}>
        {icon}
      </span></motion.div>
      <h1 className="m-0 text-4xl font-bold">{title}</h1>
      <p className="m-0 text-2xl">{text}</p>
      {mine && !boom && (
        <button onClick={() => socket.emit("bomb:pass")} className="rounded-full bg-cream px-6 py-3 text-lg font-bold text-ink">
          Can't flick? Tap to pass
        </button>
      )}
      {!flick && !out && !over && (
        <button onClick={enable} className="rounded-2xl bg-lime px-8 py-4 text-2xl font-bold text-ink">Enable flick</button>
      )}
    </div>
  );
}












