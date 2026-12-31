import { useEffect, useState } from "react";
import type { Socket } from "socket.io-client";

import ShakeFx from "./ShakeFx"; export type ShakeState = { winner: string; left: number; scores: { id: string; name: string; colour: string; shakes: number; progress: number; connected: boolean }[] };

export function useShake(socket: Socket) {
  const [state, setState] = useState<ShakeState | null>(null);
  useEffect(() => {
    socket.on("shake:state", setState);
    return () => {
      socket.off("shake:state", setState);
    };
  }, [socket]);
  return state;
}

export default function ShakeHost({ socket }: { socket: Socket }) {
  const state = useShake(socket);
  if (!state) return null;
  const champion = state.scores.find((s) => s.id === state.winner);

  return (
    <div className="candy-world fixed inset-0 z-40 flex flex-col items-center gap-4 overflow-auto bg-[#F7F3EA] p-6 text-center text-[#FFFDF7]">
      <ShakeFx state={state} onAgain={() => { socket.emit("game:end"); socket.emit("game:start", "shake"); }} /><h1 className="m-0 text-4xl font-bold md:text-6xl">{champion ? "WE HAVE A CHAMPION!" : "SHAKE BATTLE"}</h1>
      <p className="m-0 rounded-full bg-[#FFD43B] text-[#4B2A7B] px-6 py-2 text-3xl font-bold">{champion ? champion.name : `${state.left}s`}</p>
      <div className="grid w-full max-w-5xl gap-4 md:grid-cols-2">
        {state.scores.map((s, i) => (
          <div key={s.id} className={`rounded-3xl p-4 text-left shadow-lg ${s.id === state.winner ? "bg-[#55D6A0] text-[#4B2A7B]" : "bg-white"} ${s.connected ? "" : "opacity-50"}`}>
            <div className="flex items-center gap-3 text-2xl font-bold">
              <span>#{i + 1}</span>
              <span className="grid size-11 place-items-center rounded-full text-white" style={{ background: s.colour }}>{s.name[0]}</span>
              <span className="flex-1 truncate">{s.name}{i === 0 && s.shakes > 0 ? " (leader)" : ""}</span>
              <span>{s.progress}%</span>
            </div>
            <div className="mt-3 h-5 overflow-hidden rounded-full bg-[#252525]/10">
              <div className="h-full rounded-full bg-[#FF5FA2] transition-all duration-150" style={{ width: `${s.progress}%` }} />
            </div>
          </div>
        ))}
      </div>
      <button onClick={() => socket.emit("game:end")} className="rounded-2xl bg-[#FFD43B] text-[#4B2A7B] px-8 py-3 text-xl font-bold">Back to lobby</button>
    </div>
  );
}








