import { useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import { createSound } from "../tiltRacer/sound";

type State = { phase: string; round: number; last: string; players: { id: string; name: string; colour: string; wins: number; ms: number; early: boolean }[] };

export default function Duel({ socket, id }: { socket: Socket; id?: string }) {
  const [state, setState] = useState<State | null>(null);
  const green = useRef(0);
  const sound = useRef<ReturnType<typeof createSound> | null>(null);

  useEffect(() => {
    sound.current = createSound();
    socket.on("duel:state", setState);
    return () => {
      socket.off("duel:state", setState);
      sound.current?.close();
    };
  }, [socket]);

  useEffect(() => {
    green.current = state?.phase === "go" ? performance.now() : 0;
    if (state?.phase === "go") sound.current?.coin();
    if (state?.phase === "over") sound.current?.win();
  }, [state?.phase, state?.round]);

  if (!state) return null;
  const go = state.phase === "go";
  const me = state.players.find((p) => p.id === id);
  const ranked = [...state.players].sort((a, b) => b.wins - a.wins);
  const champion = ranked.filter((p) => p.wins === ranked[0]?.wins).map((p) => p.name).join(" & ");
  const title = go ? "TAP NOW!" : state.phase === "wait" ? "Wait for green..." : state.phase === "result" ? state.last : `${champion} wins!`;

  return (
    <div className={`${go ? "bg-[#1F9D5A]" : "candy-world"} fixed inset-0 z-40 flex flex-col items-center justify-center gap-4 overflow-auto p-5 text-center text-[#FFFDF7]`}>
      <p className="m-0 text-xl">Round {state.round} of 5</p>
      <h1 className="m-0 text-4xl md:text-6xl">{title}</h1>
      <div className="w-full max-w-md">
        {ranked.map((p) => (
          <div key={p.id} className="mb-2 flex items-center gap-3 rounded-2xl bg-white p-3 text-lg font-bold">
            <span className="size-6 rounded-full" style={{ background: p.colour }} />
            <span className="flex-1 truncate text-left">{p.name}</span>
            <span>{p.early ? "Too early!" : p.ms ? `${p.ms} ms` : ""}</span>
            <span className="rounded-full bg-[#FFD43B] px-3">{p.wins}</span>
          </div>
        ))}
      </div>
      {me && (state.phase === "wait" || go) && (
        <button onPointerDown={() => socket.emit("duel:tap", green.current ? performance.now() - green.current : null)} className="size-48 shrink-0 touch-manipulation select-none rounded-full border-8 border-[#FFFDF7] bg-[#FFD43B] text-4xl font-bold text-[#4B2A7B] shadow-xl">
          TAP
        </button>
      )}
      {!id && (
        <button onClick={() => socket.emit("game:end")} className="rounded-2xl bg-[#FFD43B] px-8 py-3 text-xl font-bold text-[#4B2A7B]">Back to lobby</button>
      )}
    </div>
  );
}
