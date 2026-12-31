import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import type { Socket } from "socket.io-client";
import { createSound } from "../tiltRacer/sound";

type State = { rope: number; winner: string; left: number; players: { id: string; name: string; colour: string; team: string }[] };
const TEAMS: Record<string, { name: string; colour: string }> = { A: { name: "Strawberry", colour: "#FF5FA2" }, B: { name: "Mint", colour: "#55D6A0" } };

function useTug(socket: Socket) {
  const [state, setState] = useState<State | null>(null);
  const sound = useRef<ReturnType<typeof createSound> | null>(null);
  useEffect(() => {
    sound.current = createSound();
    socket.on("tug:state", setState);
    return () => {
      socket.off("tug:state", setState);
      sound.current?.close();
    };
  }, [socket]);
  useEffect(() => {
    if (state?.winner) sound.current?.win();
  }, [state?.winner]);
  return state;
}

function Board({ state }: { state: State }) {
  const title = !state.winner ? `${state.left}s` : state.winner === "draw" ? "It's a draw!" : `Team ${TEAMS[state.winner].name} wins!`;
  return (
    <div className="w-full max-w-4xl">
      <h1 className="m-0 text-4xl md:text-6xl">{title}</h1>
      <div className="relative my-8 h-28">
        <div className="absolute inset-y-0 left-1/2 w-1 bg-[#FFFDF7]" />
        <div className="absolute inset-x-0 top-1/2 h-4 -translate-y-1/2 rounded-full" style={{ background: "repeating-linear-gradient(45deg, #fff 0 12px, #FF4F6D 12px 24px)" }} />
        <motion.div animate={{ left: `${50 + state.rope * 0.4}%` }} className="absolute top-1/2 -ml-8 -mt-8 grid size-16 place-items-center rounded-full border-8 border-[#FFFDF7] bg-[#FFD43B]" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {["A", "B"].map((team) => (
          <div key={team} className="rounded-3xl bg-white p-3">
            <p className="m-0 rounded-full py-1 text-xl font-bold" style={{ background: TEAMS[team].colour }}>{TEAMS[team].name}</p>
            {state.players.filter((p) => p.team === team).map((p) => <p key={p.id} className="m-0 truncate text-lg">{p.name}</p>)}
          </div>
        ))}
      </div>
    </div>
  );
}

const screen = "candy-world fixed inset-0 z-40 flex flex-col items-center justify-center gap-4 overflow-auto p-5 text-center text-[#FFFDF7]";

export function TugHost({ socket }: { socket: Socket }) {
  const state = useTug(socket);
  if (!state) return null;
  return (
    <div className={screen}>
      <Board state={state} />
      <button onClick={() => socket.emit("game:end")} className="rounded-2xl bg-[#FFD43B] px-8 py-3 text-xl font-bold text-[#4B2A7B]">Back to lobby</button>
    </div>
  );
}

export function TugPad({ socket, id }: { socket: Socket; id: string }) {
  const state = useTug(socket);
  if (!state) return null;
  const team = TEAMS[state.players.find((p) => p.id === id)?.team ?? "A"];
  return (
    <div className={`${screen} select-none touch-manipulation`}>
      <Board state={state} />
      {!state.winner && (
        <motion.button whileTap={{ scale: 0.9 }} onPointerDown={() => { socket.emit("tug:pull"); navigator.vibrate?.(20); }} className="size-48 shrink-0 rounded-full border-8 border-[#FFFDF7] text-4xl font-bold text-[#4B2A7B] shadow-xl" style={{ background: team.colour }}>
          PULL!
        </motion.button>
      )}
      <p className="m-0 text-xl">You're on Team {team.name}</p>
    </div>
  );
}
