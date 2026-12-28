import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { io } from "socket.io-client";

export default function Host() {
  const [code, setCode] = useState("");

  useEffect(() => {
    const socket = io();
    socket.on("connect", () => socket.emit("room:create", setCode));
    socket.on("disconnect", () => setCode(""));
    return () => {
      socket.disconnect();
    };
  }, []);

  const joinUrl = `${location.origin}/?room=${code}`;

  return (
    <main className="sunburst flex min-h-screen flex-col items-center justify-center gap-8 p-6 text-center text-cream">
      <h1 className="pop-title m-0 font-display text-3xl font-normal md:text-6xl">SCAN TO JOIN</h1>
      {code ? (
        <motion.div
          initial={{ scale: 0.5, rotate: -8 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", bounce: 0.5 }}
          className="rounded-[3rem] bg-cream p-8 text-ink shadow-[10px_12px_0_var(--purple-dark)]"
        >
          <QRCodeSVG value={joinUrl} size={280} bgColor="transparent" fgColor="#2A0A3D" />
          <p className="m-0 mt-5 font-display text-5xl text-purple">{code}</p>
        </motion.div>
      ) : (
        <p className="text-3xl">Creating your room...</p>
      )}
      <p className="m-0 break-all text-xl">{code && joinUrl}</p>
      <a href="/" className="rounded-xl bg-lime px-6 py-2 font-bold text-ink">Back home</a>
    </main>
  );
}
