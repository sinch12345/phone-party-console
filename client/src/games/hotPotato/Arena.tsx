import { motion } from "framer-motion";
import Mascot from "./Mascot";
import type { BombState } from "./BombHost";

export type Friend = { id: string; name: string; colour: string; connected: boolean };

export default function Arena({ players, state }: { players: Friend[]; state: BombState }) {
  const spot = (id: string, radius: number) => {
    const angle = (players.findIndex((p) => p.id === id) / players.length) * Math.PI * 2 - Math.PI / 2;
    return { left: `${50 + Math.cos(angle) * radius}%`, top: `${50 + Math.sin(angle) * radius}%` };
  };
  return (
    <div className="relative size-60 shrink-0">
      {players.map((p) => (
        <div key={p.id} style={spot(p.id, 42)} className={`absolute w-16 -translate-x-1/2 -translate-y-1/2 rounded-2xl border-4 bg-cream p-1 text-ink ${p.id === state.holder ? "border-[#FFD43B]" : "border-[#55D6A0]"} ${state.alive.includes(p.id) ? "" : "opacity-40 grayscale"}`}>
          <span className="mx-auto block size-5 rounded-full" style={{ background: p.colour }} />
          <p className="m-0 truncate text-xs font-bold">{p.name}</p>
        </div>
      ))}
      <motion.div initial={false} animate={spot(state.holder, 16)} transition={{ type: "spring", bounce: 0.35 }} className="absolute">
        <div className="-translate-x-1/2 -translate-y-1/2">
          <Mascot mood={state.phase === "boom" ? "boom" : "scared"} size={80} />
        </div>
      </motion.div>
    </div>
  );
}
