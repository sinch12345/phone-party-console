import BombPad from "../../games/hotPotato/BombPad";
import type { BombState } from "../../games/hotPotato/BombHost";
import TiltPad from "../../games/tiltRacer/TiltPad";
import Countdown from "../../components/Countdown";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { io, type Socket } from "socket.io-client";

const COLOURS = ["#FF5C5C", "#3454D1", "#55D6A0", "#FFD43B", "#FF914D", "#F5109B", "#72DDF7", "#9200C8"];
import OnlineBar from "./OnlineBar"; import type { Friend } from "../../games/hotPotato/Arena"; import ShakePad from "../../games/shake/ShakePad"; import { TugPad } from "../../games/tug/TugOfWar"; import Duel from "../../games/duel/Duel"; type Me = { id: string; token: string; name: string; colour: string };

export default function Player({ code }: { code: string }) {
  const key = `ppc-${code}`;
  const socketRef = useRef<Socket | null>(null);
  const [name, setName] = useState("");
  const [colour, setColour] = useState(COLOURS[0]);
  const [me, setMe] = useState<Me | null>(null);
  const [online, setOnline] = useState(false);
  const [error, setError] = useState(""); const [mode, setMode] = useState("party"); const [count, setCount] = useState<number | null>(null); const [playing, setPlaying] = useState(""); const [bomb, setBomb] = useState<BombState | null>(null); const [roster, setRoster] = useState<Friend[]>([]);

  function join(data: { name: string; colour: string; token?: string }) {
    socketRef.current?.emit("player:join", { code, ...data }, (res: Me & { error?: string }) => {
      if (res.error) return setError(res.error);
      setError("");
      setMe(res);
      localStorage.setItem(key, JSON.stringify(res));
      navigator.vibrate?.(80);
    });
  }

  useEffect(() => {
    const socket = io();
    socketRef.current = socket;
    socket.on("connect", () => {
      setOnline(true);
      const saved = localStorage.getItem(key);
      if (saved) join(JSON.parse(saved));
    });
    socket.on("game:countdown", setCount); socket.on("game:playing", (g: string) => { setPlaying(g); if (!g) setBomb(null); }); socket.on("bomb:state", setBomb); socket.on("room:players", setRoster); socket.on("room:mode", setMode); socket.on("disconnect", () => setPlaying("")); socket.on("disconnect", () => { setOnline(false); setCount(null); });
    socket.on("room:closed", () => {
      setMe(null);
      setError("The host closed this room.");
    });
    return () => {
      socket.disconnect();
    };
  }, [code]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-6 text-center" style={{ background: me?.colour ?? "var(--purple)" }}>
      <div className="w-full max-w-sm rounded-[2.5rem] bg-cream p-6 text-ink">
        {me ? (
          <motion.div initial={{ scale: 0.5 }} animate={{ scale: 1 }}>
            <h1 className="m-0 break-words font-display text-3xl font-normal">{me.name}</h1>
            <p className="text-2xl">{mode === "online" ? "You're in! This is an online room." : "You're in! Watch the big screen."}</p>
          </motion.div>
        ) : (
          <div className="flex flex-col gap-5">
            <h1 className="m-0 font-display text-2xl font-normal text-purple">ROOM {code}</h1>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={12} placeholder="Your nickname" aria-label="Your nickname" className="rounded-2xl border-4 border-purple bg-white p-4 text-center text-2xl" />
            <div className="grid grid-cols-4 gap-3">
              {COLOURS.map((c) => (
                <button key={c} aria-label={`Colour ${c}`} aria-pressed={c === colour} onClick={() => setColour(c)} className={`aspect-square rounded-full border-4 ${c === colour ? "scale-110 border-ink" : "border-transparent"}`} style={{ background: c }} />
              ))}
            </div>
            <motion.button whileTap={{ scale: 0.92 }} disabled={!online || !name.trim()} onClick={() => join({ name, colour })} className="rounded-2xl bg-lime py-5 text-3xl font-bold shadow-[0_6px_0_var(--purple-dark)] disabled:opacity-50">
              Join party
            </motion.button>
          </div>
        )}
        <Countdown value={count} />{me && socketRef.current && <OnlineBar socket={socketRef.current} code={code} me={me} playing={playing} roster={roster} onOnline={() => setMode("online")} />}{playing === "duel" && me && socketRef.current && <Duel socket={socketRef.current} id={me.id} />}{playing === "tug" && me && socketRef.current && <TugPad socket={socketRef.current} id={me.id} />}{playing === "shake" && me && socketRef.current && <ShakePad socket={socketRef.current} id={me.id} host={roster.find((p) => p.connected)?.id === me.id} />}{playing === "bomb" && bomb && me && socketRef.current && <BombPad name={me.name} socket={socketRef.current} state={bomb} id={me.id} colour={me.colour} players={roster} />}{playing === "tilt" && me && socketRef.current && <TiltPad socket={socketRef.current} colour={me.colour} id={me.id} online={mode === "online"} />}{error && <p className="font-bold">{error}</p>}
        <p className="m-0 mt-4">{online ? "Connected" : "Reconnecting..."}</p>
      </div>
    </main>
  );
}




















