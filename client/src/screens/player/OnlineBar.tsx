import { useEffect } from "react";
import { motion } from "framer-motion";
import type { Socket } from "socket.io-client";
import type { Friend } from "../../games/hotPotato/Arena";

type Props = { socket: Socket; code: string; me: { id: string }; playing: string; roster: Friend[]; onOnline: () => void };

export default function OnlineBar({ socket, code, me, playing, roster, onOnline }: Props) {
  useEffect(() => {
    socket.emit("online:hello", code, onOnline);
  }, [me]);

  if (!roster.length) return null;
  const host = roster.find((p) => p.connected)?.id === me.id;
  const style = "rounded-full bg-[#FFD43B] px-5 py-3 text-lg font-bold text-[#20243A] disabled:opacity-40";

  if (playing) return host ? (
    <button className={`fixed bottom-1 right-1 z-[45] scale-75 opacity-70 ${style}`} onClick={() => socket.emit("online:end")}>End game</button>
  ) : null;

  const count = roster.filter((p) => p.connected).length;
  return (
    <div className="fixed inset-0 z-[45] flex flex-col items-center gap-4 overflow-auto candy-world p-6 text-center font-['Inter'] text-[#FAF9F6]">
      <h1 className="m-0 font-['Space_Grotesk'] text-4xl font-bold tracking-tight">Party lobby</h1>
      <p className="m-0 text-xl">{count}/8 players. Waiting for everyone!</p>
      <div className="grid w-full max-w-sm grid-cols-2 gap-3">
        {roster.map((p) => (
          <motion.div key={p.id} initial={{ scale: 0 }} animate={{ scale: 1 }} className={`rounded-2xl border border-white/15 bg-white/5 p-4 shadow-lg ${p.connected ? "" : "opacity-40"}`}>
            <span className="mx-auto block size-12 rounded-full" style={{ background: p.colour }} />
            <p className="m-0 truncate font-bold">{p.name}{p.id === me.id ? " (you)" : ""}</p>
          </motion.div>
        ))}
      </div>
      {host ? (
        <div className="flex flex-wrap justify-center gap-3">
          <button className={style} onClick={() => {
            if (navigator.share) navigator.share({ url: location.href }).catch(() => {});
            else navigator.clipboard.writeText(location.href);
          }}>Invite friends</button>
          <button className={style} onClick={() => socket.emit("online:start", "tilt")}>Start race</button><button className={style} onClick={() => socket.emit("online:start", "shake")}>Start shake</button><button className={style} onClick={() => socket.emit("online:start", "tug")}>Start tug</button><button className={style} onClick={() => socket.emit("online:start", "duel")}>Start duel</button>
          <button className={style} disabled={count < 2} onClick={() => socket.emit("online:start", "bomb")}>Start bomb</button>
        </div>
      ) : (
        <p className="m-0 text-lg">The host will start the game.</p>
      )}
    </div>
  );
}











