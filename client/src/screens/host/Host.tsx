import BombHost, { type BombState } from "../../games/hotPotato/BombHost";
import TiltHost from "../../games/tiltRacer/TiltHost";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { io, type Socket } from "socket.io-client";
import Countdown from "../../components/Countdown";

import ShakeHost from "../../games/shake/ShakeHost"; import { TugHost } from "../../games/tug/TugOfWar"; import Duel from "../../games/duel/Duel"; type Player = { id: string; name: string; colour: string; connected: boolean };

export default function Host() {
  const socketRef = useRef<Socket | null>(null);
  const [code, setCode] = useState(""); const [mode, setMode] = useState("party"); const [shared, setShared] = useState(""); useEffect(() => { if (code) socketRef.current?.emit("room:mode", mode); }, [mode, code]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [count, setCount] = useState<number | null>(null); const [playing, setPlaying] = useState(""); const [choice, setChoice] = useState(new URLSearchParams(location.search).get("game") ?? "tilt"); const [bomb, setBomb] = useState<BombState | null>(null);
  

  useEffect(() => {
    const socket = io();
    socketRef.current = socket;
    socket.on("connect", () => socket.emit("room:create", setCode));
    socket.on("room:players", setPlayers);
    socket.on("game:countdown", setCount); socket.on("game:playing", (g: string) => { setPlaying(g); if (!g) setBomb(null); }); socket.on("bomb:state", setBomb); socket.on("disconnect", () => setPlaying(""));
    socket.on("disconnect", () => {
      setCode("");
      setPlayers([]);
      setCount(null);
    });
    return () => {
      socket.disconnect();
    };
  }, []);

  const ready = players.filter((p) => p.connected).length >= (choice === "bomb" || choice === "tug" ? 2 : 1); const joinUrl = `${location.origin}/?room=${code}`;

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
      <div className="flex flex-wrap items-center justify-center gap-3">
        {[["party", "Party: same room"], ["online", "Online: far away"]].map(([key, label]) => (
          <button key={key} aria-pressed={mode === key} onClick={() => setMode(key)} className={`rounded-full px-5 py-2 text-xl font-bold ${mode === key ? "bg-lime text-ink" : "bg-purple-dark text-cream"}`}>
            {label}
          </button>
        ))}
        {mode === "online" && (
          <button disabled={!code} onClick={async () => {
            if (navigator.share) return navigator.share({ title: "Phone Party", url: joinUrl }).catch(() => {});
            await navigator.clipboard.writeText(joinUrl);
            setShared("Link copied!");
          }} className="rounded-full bg-cream px-5 py-2 text-xl font-bold text-ink">
            {shared || "Share invite link"}
          </button>
        )}
      </div>
      <div className="flex flex-wrap justify-center gap-4">
        {[["tilt", "Tilt Racer"], ["bomb", "Hot Potato Bomb (2+)"], ["shake", "Shake Battle"], ["tug", "Tug of War (2+)"], ["duel", "Reaction Duel"]].map(([key, label]) => (
          <button key={key} aria-pressed={choice === key} onClick={() => setChoice(key)} className={`rounded-2xl border-4 px-6 py-3 text-2xl font-bold ${choice === key ? "border-lime bg-cream text-ink" : "border-cream text-cream"}`}>
            {label}
          </button>
        ))}
      </div>
      <motion.button whileHover={{ y: -4 }} whileTap={{ scale: 0.95 }} disabled={!ready} onClick={() => socketRef.current?.emit("game:start", choice)} className="rounded-2xl bg-lime px-12 py-4 text-3xl font-bold text-ink shadow-[0_7px_0_var(--purple-dark)] disabled:opacity-50">
        Start game
      </motion.button>
      <a href="/" className="font-bold underline">Back home</a>
      <Countdown value={count} />{playing === "duel" && socketRef.current && <Duel socket={socketRef.current} />}{playing === "tug" && socketRef.current && <TugHost socket={socketRef.current} />}{playing === "shake" && socketRef.current && <ShakeHost socket={socketRef.current} />}{playing === "bomb" && bomb && socketRef.current && <BombHost socket={socketRef.current} state={bomb} players={players} />}{playing === "tilt" && socketRef.current && <TiltHost socket={socketRef.current} players={players} />}
    </main>
  );
}














