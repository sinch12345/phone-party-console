import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { io } from "socket.io-client";

const shapes = [
  "left-[8%] top-[15%] size-20 rounded-full bg-coral",
  "right-[10%] top-[20%] size-24 rotate-12 rounded-3xl bg-sun",
  "left-[15%] bottom-[15%] size-16 -rotate-12 rounded-2xl bg-mint",
  "right-[18%] bottom-[12%] size-20 rounded-full bg-lavender",
];

export default function App() {
  const [online, setOnline] = useState(false);

  useEffect(() => {
    const socket = io();
    socket.on("connect", () => setOnline(true));
    socket.on("disconnect", () => setOnline(false));
    return () => {
      socket.disconnect();
    };
  }, []);

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center gap-8 overflow-hidden p-6 text-center">
      {shapes.map((shape, i) => (
        <motion.div
          key={shape}
          aria-hidden
          className={`absolute opacity-80 ${shape}`}
          animate={{ y: [0, -18, 0] }}
          transition={{ duration: 3 + i * 0.5, repeat: Infinity }}
        />
      ))}

      <h1 className="relative font-display text-6xl font-bold md:text-8xl">
        Phone Party
      </h1>
      <p className="relative max-w-md text-xl">
        Your phones are the controllers. Gather your friends.
      </p>

      <motion.button
        whileHover={{ y: -4 }}
        whileTap={{ scale: 0.95 }}
        className="relative rounded-2xl border-4 border-text bg-primary px-10 py-4 font-display text-2xl text-white shadow-[0_6px_0_var(--text)]"
      >
        Create room
      </motion.button>

      <p className={`relative rounded-full px-4 py-2 font-bold ${online ? "bg-mint" : "bg-coral"}`}>
        {online ? "Server connected" : "Server offline"}
      </p>
    </main>
  );
}
