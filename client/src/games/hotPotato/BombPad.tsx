import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { Socket } from "socket.io-client";
import type { BombState } from "./BombHost";

type Friend = { id: string; name: string; colour: string; connected: boolean };
type Props = { socket: Socket; state: BombState; id: string; name: string; colour: string; players?: Friend[] };
const head = "font-['Space_Grotesk'] font-bold tracking-tight";

function Bomb({ worried }: { worried: boolean }) {
  return (
    <motion.svg viewBox="0 0 200 200" className="w-full max-w-60" aria-hidden animate={{ y: [0, -10, 0], rotate: worried ? [-5, 5, -5] : [-2, 2, -2] }} transition={{ repeat: Infinity, duration: worried ? 0.7 : 3 }}>
      <defs>
        <radialGradient id="shell" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#6B7299" /><stop offset=".45" stopColor="#2F3454" /><stop offset="1" stopColor="#0D0F1C" />
        </radialGradient>
        <radialGradient id="glow"><stop offset="0" stopColor="#FFD166" /><stop offset="1" stopColor="#FFD166" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="95" cy="188" rx="55" ry="8" fill="#000" opacity=".3" />
      <path d="M128 50q8-30 38-24" fill="none" stroke="#B9A5F5" strokeWidth="6" strokeLinecap="round" />
      <motion.circle cx="168" cy="26" r="26" fill="url(#glow)" animate={{ scale: [0.7, 1.2, 0.7] }} transition={{ repeat: Infinity, duration: 0.5 }} />
      <circle cx="168" cy="26" r="6" fill="#FAF9F6" />
      <rect x="107" y="42" width="34" height="28" rx="7" fill="#4A5078" transform="rotate(32 124 56)" />
      <circle cx="95" cy="115" r="70" fill="url(#shell)" />
      <path d="M45 95q8-30 38-40" fill="none" stroke="#FAF9F6" strokeWidth="6" strokeLinecap="round" opacity=".35" />
      {[75, 118].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="112" rx="13" ry={worried ? 17 : 13} fill="#FAF9F6" />
          <circle cx={x} cy={worried ? 108 : 114} r="6" fill="#20243A" />
          <circle cx={x + 2} cy={worried ? 105 : 111} r="2" fill="#FAF9F6" />
        </g>
      ))}
      <path d={worried ? "M82 148q14-12 30 0" : "M80 142q16 14 34 0"} fill="none" stroke="#FAF9F6" strokeWidth="5" strokeLinecap="round" />
    </motion.svg>
  );
}

export default function BombPad({ socket, state, id, name, colour, players = [] }: Props) {
  const [flick, setFlick] = useState(false);
  const last = useRef(0);
  const place = useRef(0);
  const total = useRef(state.alive.length);
  total.current = Math.max(total.current, state.alive.length);
  const out = !state.alive.includes(id);
  const over = state.phase === "over";
  const won = over && state.holder === id;
  const mine = state.holder === id && !over && !out;
  const boom = mine && state.phase === "boom";
  const host = players.find((p) => p.connected)?.id === id;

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

  let key = "safe", accent = "#80D6B0", title = "You're safe...", sub = "for now!", text = `${state.name} has the bomb.`;
  if (mine) [key, accent, title, sub, text] = ["mine", "#FFD43B", "YOUR TURN.", "DON'T HOLD IT.", "Pass the bomb before time runs out."];
  if (out || boom) [key, accent, title, sub, text] = ["out", "#FFD43B", "Boom.", "You're out.", boom ? "The fuse ran out." : `You placed #${place.current}. Now spectating: ${state.name} has the bomb.`];
  if (over) [key, accent, title, sub, text] = ["over", "#FFD166", won ? "Victory." : "Game over.", won ? "You survived!" : `${state.name} wins!`, "The last player standing takes it."];

  return (
    <div className="candy-world fixed inset-0 z-40 flex flex-col overflow-auto bg-[#20243A] p-5 text-center font-['Inter'] text-[#FAF9F6]" style={{ backgroundImage: `radial-gradient(circle at 50% 38%, ${accent}38, transparent 65%)` }}>
      <header className="flex items-center justify-between">
        <span className={`${head} text-sm tracking-[0.3em]`}>HOT POTATO</span>
        <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs">Round {Math.max(1, total.current - state.alive.length + (over ? 0 : 1))}</span>
      </header>
      <div className="mt-3 flex items-center justify-center gap-2 text-sm">
        <span className="size-3 rounded-full" style={{ background: colour }} />
        {name} · {state.alive.length} left
      </div>

      <AnimatePresence mode="wait">
        <motion.main key={key} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-1 flex-col items-center justify-center gap-3 py-4">
          {over ? (
            <svg viewBox="0 0 100 100" className="w-44" aria-hidden>
              <path d="M28 14h44v22a22 22 0 0 1-44 0Z" fill="#FFD166" />
              <path d="M28 20H14q0 22 18 24M72 20h14q0 22-18 24" fill="none" stroke="#FFD166" strokeWidth="5" />
              <path d="M45 56h10v18H45zM32 74h36v12H32z" fill="#B9A5F5" />
            </svg>
          ) : key === "out" ? (
            <div className="relative grid size-52 place-items-center">
              {["#FFD43B", "#FFD166", "#FAF9F6"].map((c, i) => (
                <motion.span key={c} className="absolute rounded-full border-8" style={{ borderColor: c, width: 200 - i * 55, height: 200 - i * 55 }} initial={{ scale: 0 }} animate={{ scale: [0, 1.2, 1], opacity: [1, 1, 0.5] }} transition={{ delay: i * 0.12 }} />
              ))}
            </div>
          ) : (
            <Bomb worried={mine} />
          )}
          <h1 className={`${head} m-0 text-4xl`}>{title}<br /><span style={{ color: accent }}>{sub}</span></h1>
          <p className="m-0 max-w-xs text-white/70">{text}</p>
        </motion.main>
      </AnimatePresence>

      {players.length > 0 && !over && (
        <div className="mb-4 flex flex-wrap justify-center gap-2">
          {players.map((p) => (
            <span key={p.id} title={p.name} className={`grid size-9 place-items-center rounded-full text-sm font-semibold text-[#4B2A7B] ${p.id === state.holder ? "ring-4 ring-[#FFD166]" : ""} ${state.alive.includes(p.id) ? "" : "opacity-25"}`} style={{ background: p.colour }}>{p.name[0]}</span>
          ))}
        </div>
      )}

      {mine && !boom && (
        <>
          <motion.button whileTap={{ scale: 0.96 }} onClick={flick ? () => socket.emit("bomb:pass") : enable} className={`${head} w-full rounded-2xl bg-[#FFD43B] py-5 text-2xl text-[#4B2A7B] shadow-[0_10px_30px_#FF625766]`}>
            {flick ? "FLICK TO PASS \u2197" : "ENABLE FLICK \u2197"}
          </motion.button>
          <button onClick={() => socket.emit("bomb:pass")} className="mt-3 text-sm text-white/70 underline">Can't flick? Tap to pass</button>
        </>
      )}
      {!mine && !out && !over && !flick && (
        <button onClick={enable} className="rounded-2xl border border-white/20 py-4 font-semibold">Enable flick</button>
      )}
      {over && host && (
        <button onClick={() => socket.emit("online:end")} className={`${head} rounded-2xl bg-[#FFD43B] py-4 text-xl text-[#4B2A7B]`}>PLAY AGAIN</button>
      )}
    </div>
  );
}




