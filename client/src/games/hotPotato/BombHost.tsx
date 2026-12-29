import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { Socket } from "socket.io-client";
import { createSound } from "../tiltRacer/sound";

export type BombState = { phase: "live" | "boom" | "over"; holder: string; name: string; alive: string[] };
type Props = { socket: Socket; state: BombState; players: { id: string; name: string; colour: string }[] };

export default function BombHost({ socket, state, players }: Props) {
  const sound = useRef<ReturnType<typeof createSound> | null>(null);
  const [round] = useState(players.map((p) => p.id));

  useEffect(() => {
    sound.current = createSound();
    return () => sound.current?.close();
  }, []);

  useEffect(() => {
    if (state.phase === "live") sound.current?.coin();
    if (state.phase === "boom") sound.current?.boost();
    if (state.phase === "over") sound.current?.win();
  }, [state.phase, state.holder]);

  const title = state.phase === "boom" ? "BOOM!" : state.phase === "over" ? `${state.name} wins!` : "PASS THE BOMB";

  return (
    <div className="sunburst fixed inset-0 z-40 flex flex-col items-center justify-center gap-10 overflow-auto p-6 text-center">
      <motion.h1 key={title} initial={{ scale: 0.3 }} animate={{ scale: 1 }} className="pop-title m-0 font-display text-4xl font-normal md:text-7xl">
        {title}
      </motion.h1>
      <div className="flex flex-wrap justify-center gap-6">
        {players.filter((p) => round.includes(p.id)).map((p) => {
          const holding = p.id === state.holder && state.phase !== "over";
          const out = !state.alive.includes(p.id);
          return (
            <motion.div key={p.id} animate={{ scale: holding ? 1.2 : 1, rotate: holding ? [-4, 4, -4] : 0 }} transition={{ rotate: { repeat: Infinity, duration: 0.4 } }} className="w-44 rounded-[2rem] border-8 bg-cream p-4 text-ink" style={{ borderColor: p.colour, opacity: out ? 0.35 : 1 }}>
              <div className="h-20 text-6xl">{holding ? (state.phase === "boom" ? "\u{1F4A5}" : "\u{1F4A3}") : out ? "\u{1F480}" : "\u{1F642}"}</div>
              <p className="m-0 break-words text-2xl font-bold">{p.name}</p>
            </motion.div>
          );
        })}
      </div>
      <button onClick={() => socket.emit("game:end")} className="rounded-xl bg-lime px-8 py-3 text-xl font-bold text-ink">Back to lobby</button>
    </div>
  );
}
