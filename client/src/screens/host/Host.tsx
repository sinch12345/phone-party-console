import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { io } from "socket.io-client";

type Player = { id: string; name: string; colour: string; connected: boolean };

export default function Host() {
  const [code, setCode] = useState("");
  const [players, setPlayers] = useState<Player[]>([]);

  useEffect(() => {
    const socket = io();
    socket.on("connect", () => socket.emit("room:create", setCode));
    socket.on("room:players", setPlayers);
    socket.on("disconnect", () => {
      setCode("");
      setPlayers([]);
    });
    return () => {
      socket.disconnect();
    };
  }, []);

  const joinUrl = `${location.origin}/?room=${code}`;

  return (
    <main className="sunburst flex min-h-screen flex-col items-center gap-8 p-6 text-center text-cream">
      <h1 className="pop-title m-0 font-display text-3xl font-normal md:text-6xl">SCAN TO JOIN</h1>
      <div className="flex flex-wrap items-start justify-center gap-10">
        <div className="rounded-[3rem] bg-cream p-8 text-ink shadow-[10px_12px_0_var(--purple-dark)]">
          {code ? <QRCodeSVG value={joinUrl} size={280} bgColor="transparent" fgColor="#2A0A3D" /> : <p>Creating your room...</p>}
          <p className="m-0 mt-5 font-display text-5xl text-purple">{code}</p>
        </div>
        <section className="w-80">
          <p className="mt-0 text-3xl font-bold">{players.length}/8 players</p>
          <div className="flex flex-col gap-3">
            <AnimatePresence>
              {players.map((p) => (
                <motion.div key={p.id} initial={{ x: 80, opacity: 0 }} animate={{ x: 0, opacity: p.connected ? 1 : 0.45 }} className="flex items-center gap-4 rounded-full bg-cream p-3 text-2xl font-bold text-ink">
                  <span className="size-10 shrink-0 rounded-full" style={{ background: p.colour }} />
                  {p.name}
                  {!p.connected && <span className="ml-auto text-base">away</span>}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </section>
      </div>
      <a href="/" className="rounded-xl bg-lime px-6 py-2 font-bold text-ink">Back home</a>
    </main>
  );
}
