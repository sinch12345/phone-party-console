import { useEffect, useRef, useState } from "react";
import { createSound, toggleMute } from "../tiltRacer/sound";
import type { ShakeState } from "./ShakeHost";

export default function ShakeFx({ state, shakes = 0, onAgain }: { state: ShakeState; shakes?: number; onAgain?: () => void }) {
  const sound = useRef<ReturnType<typeof createSound> | null>(null);
  const [off, setOff] = useState(false);
  const done = Boolean(state.winner);

  useEffect(() => {
    sound.current = createSound();
    sound.current.engine(0, 0);
    sound.current.lap();
    return () => sound.current?.close();
  }, []);

  useEffect(() => {
    if (shakes) sound.current?.coin();
  }, [shakes]);

  useEffect(() => {
    if (!done && state.left > 0 && state.left <= 10) sound.current?.lap();
  }, [state.left, done]);

  useEffect(() => {
    if (!done) return;
    sound.current?.win();
    navigator.vibrate?.([200, 100, 200]);
  }, [done]);

  return (
    <>
      <button onClick={(e) => { const muted = toggleMute(); sound.current?.engine(0, 0); e.currentTarget.textContent = muted ? "Sound off" : "Sound on"; setOff(muted); }} aria-pressed={off} className="fixed right-2 top-2 z-[46] rounded-full bg-[#FFFDF7] px-3 py-1 text-sm font-bold text-[#4B2A7B]">
        Sound on
      </button>
      {done && Array.from({ length: 60 }, (_, i) => (
        <span key={i} className="pointer-events-none fixed top-0 z-[46] h-4 w-3 animate-bounce rounded-sm" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 90}%`, rotate: `${i * 40}deg`, animationDelay: `${(i % 10) / 10}s`, background: ["#FFD43B", "#FF5FA2", "#55D6A0", "#72DDF7"][i % 4] }} />
      ))}
      {done && onAgain && (
        <button onClick={onAgain} className="fixed bottom-4 left-1/2 z-[46] -translate-x-1/2 whitespace-nowrap rounded-2xl bg-[#FFD43B] px-8 py-3 text-xl font-bold text-[#4B2A7B] shadow-lg">
          Play again
        </button>
      )}
    </>
  );
}
