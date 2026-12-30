import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { Socket } from "socket.io-client";
import { createSound } from "../tiltRacer/sound";
import Mascot from "./Mascot";

export type BombState = { phase: "live" | "boom" | "over"; holder: string; name: string; alive: string[] };
type Props = { socket: Socket; state: BombState; players: { id: string; name: string; colour: string }[] };

export default function BombHost({ socket, state, players }: Props) {
  const sound = useRef<ReturnType<typeof createSound> | null>(null);
  const [seats] = useState(players.map((p) => p.id));
  const [fake, setFake] = useState(false);
  const live = state.phase === "live";

  useEffect(() => {
    sound.current = createSound();
    return () => sound.current?.close();
  }, []);

  useEffect(() => {
    if (live) sound.current?.boost();
    if (state.phase === "boom") sound.current?.boom();
    if (state.phase === "over") sound.current?.win();
  }, [state.phase, state.holder]);

  useEffect(() => {
    if (!live) return;
    let off: ReturnType<typeof setTimeout>;
    const timer = setInterval(() => {
      if (Math.random() > 0.25) return;
      setFake(true);
      sound.current?.coin();
      off = setTimeout(() => setFake(false), 500);
    }, 2500);
    return () => {
      clearInterval(timer);
      clearTimeout(off);
      setFake(false);
    };
  }, [live]);

  const spot = (id: string, radius: number) => {
    const angle = (seats.indexOf(id) / seats.length) * Math.PI * 2 - Math.PI / 2;
    return { left: `${50 + Math.cos(angle) * radius}%`, top: `${50 + Math.sin(angle) * radius}%` };
  };
  const title = state.phase === "boom" ? "BOOOOM!" : state.phase === "over" ? "BOMB SURVIVOR!" : fake ? "TICK... TICK..." : "PASS IT BEFORE IT GOES BOOM!";

  return (
    <motion.div animate={{ x: fake || state.phase === "boom" ? [-10, 10, -10, 10, 0] : 0 }} className="fixed inset-0 z-40 flex flex-col items-center gap-2 bg-[#3454D1] p-4 text-center text-[#FFFDF7]">
      <h1 className="m-0 text-3xl font-bold md:text-5xl">{title}</h1>
      {state.phase === "over" && <p className="m-0 text-3xl font-bold text-[#FFD43B]">{state.name} wins!</p>}
      <div className="relative w-full max-w-4xl flex-1">
        {players.filter((p) => seats.includes(p.id)).map((p) => {
          const holding = p.id === state.holder;
          const alive = state.alive.includes(p.id);
          return (
            <div key={p.id} style={spot(p.id, 40)} className={`absolute w-32 -translate-x-1/2 -translate-y-1/2 rounded-3xl border-8 bg-[#FFFDF7] p-2 text-[#20233D] ${holding ? "border-[#FFD43B] shadow-[0_0_40px_#FFD43B]" : alive ? "border-[#55D6A0]" : "border-gray-400 opacity-40 grayscale"}`}>
              <span className="mx-auto block size-10 rounded-full" style={{ background: p.colour }} />
              <p className="m-0 truncate text-lg font-bold">{p.name}</p>
            </div>
          );
        })}
        {state.holder && (
          <motion.div initial={false} animate={spot(state.holder, 18)} transition={{ type: "spring", bounce: 0.35 }} className="absolute">
            <div className="-translate-x-1/2 -translate-y-1/2">
              <motion.div animate={live ? { rotate: [-8, 8, -8], scale: fake ? 1.3 : 1 } : { scale: 1.4 }} transition={{ rotate: { repeat: Infinity, duration: 0.3 } }}>
                <Mascot mood={state.phase === "boom" ? "boom" : state.phase === "over" ? "happy" : "scared"} size={150} />
              </motion.div>
            </div>
          </motion.div>
        )}
        {live && (
          <svg viewBox="0 0 100 100" className="absolute left-1/2 top-1/2 size-24 -translate-x-1/2 -translate-y-1/2 animate-spin">
            <circle cx="50" cy="50" r="42" fill="none" stroke="#FFD43B" strokeWidth="9" strokeDasharray="170 100" strokeLinecap="round" />
          </svg>
        )}
      </div>
      {state.phase !== "live" && Array.from({ length: 50 }, (_, i) => (
        <motion.span key={`${state.phase}-${i}`} initial={{ y: -40 }} animate={{ y: "100vh", rotate: 360 }} transition={{ duration: 1.5 + (i % 5) * 0.3 }} className="absolute top-0 h-4 w-3" style={{ left: `${(i * 37) % 100}%`, background: ["#FFD43B", "#FF5C5C", "#55D6A0", "#B69CFF"][i % 4] }} />
      ))}
      <button onClick={() => socket.emit("game:end")} className="rounded-xl bg-[#FFD43B] px-8 py-3 text-xl font-bold text-[#20233D]">Back to lobby</button>
    </motion.div>
  );
}
