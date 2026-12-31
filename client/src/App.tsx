import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { io } from "socket.io-client";

function Scene({ hue = 0 }: { hue?: number }) {
  const trees = [[60, 190, 1.3], [130, 215, 0.9], [200, 180, 0.7], [640, 175, 0.8], [715, 210, 1.2], [770, 185, 1]];
  return (
    <svg viewBox="0 0 800 320" preserveAspectRatio="xMidYMid slice" aria-hidden className="block h-full w-full" style={{ filter: `hue-rotate(${hue}deg)` }}>
      <rect width="800" height="320" fill="#FFB36B" />
      <circle cx="560" cy="90" r="45" fill="#FFF0B3" />
      <path d="M0 220 120 90l90 90 100-120 130 150 110-100 100 90 150-120v240H0Z" fill="#E8705A" />
      <path d="M0 240 160 170l130 60 150-70 180 80 180-70v150H0Z" fill="#B8434E" />
      <path d="M0 260q200-30 400 0t400-10v70H0Z" fill="#7FC8C9" />
      <path d="M0 250 180 270l90 50H0ZM800 230 650 260l-90 60h240Z" fill="#8A5A6A" />
      <path d="M620 270 690 225l70 30 40 65H600Z" fill="#E9C9B0" />
      {trees.map(([x, y, s]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
          <rect x="-6" y="20" width="12" height="60" fill="#4A2338" />
          <path d="M0-90 38 0H-38Z" fill="#F0522D" />
          <path d="M0-55 48 40H-48Z" fill="#C92F3C" />
        </g>
      ))}
    </svg>
  );
}

const games = [
  ["Tilt Racer", "Tilt to steer"],
  ["Hot Potato Bomb", "Flick to pass"],
  ["Secret Imposter", "Find the faker"],
  ["Shake Battle", "Shake it hard"],
  ["Tug of War", "Tap fast"],
  ["Reaction Duel", "Tap first"],
  ["Draw and Guess", "Sketch it out"],
  ["Air Hockey", "Drag to hit"],
  ["Swipe Archery", "Swipe to shoot"],
  ["Maze Marble", "Tilt and roll"],
  ["Steady Hand", "Hold still"],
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
    <main>
      <section className="sunburst overflow-hidden">
        <nav className="flex flex-wrap items-center justify-between gap-3 px-5 py-5 font-bold text-cream md:px-12">
          <span className="font-display text-lime">PARTY</span>
          <div className="flex gap-8">
            <a href="#games">Games</a>
            <span title={online ? "Server connected" : "Server offline"}>
              {online ? "Online" : "Offline"}
            </span>
          </div>
          <button onClick={() => location.assign("/?host=1")} className="rounded-xl bg-lime px-5 py-2 font-bold text-ink shadow-[0_4px_0_var(--purple-dark)]">
            Create room
          </button>
        </nav>

        <motion.h1
          initial={{ y: -40, scale: 0.8 }}
          animate={{ y: 0, scale: 1 }}
          transition={{ type: "spring", bounce: 0.55 }}
          className="pop-title relative z-10 m-0 px-3 text-center font-display text-[clamp(1.6rem,6.2vw,6.5rem)] font-normal leading-[1.1]"
        >
          GRAB YOUR PHONES
          <br />
          START THE PARTY
        </motion.h1>

        <div className="relative mx-auto -mt-2 mb-10 h-[280px] max-w-6xl px-4 md:h-[400px]">
          <div className="h-full overflow-hidden rounded-full">
            <Scene />
          </div>
          <motion.a
            href="#games"
            aria-label="See the games"
            whileHover={{ scale: 1.15 }}
            whileTap={{ scale: 0.9 }}
            className="absolute left-1/2 top-1/2 -ml-12 -mt-12 grid size-24 place-items-center rounded-full bg-lime shadow-[5px_6px_0_var(--purple-dark)]"
          >
            <span className="ml-2 border-y-[18px] border-l-[30px] border-y-transparent border-l-purple" />
          </motion.a>
        </div>

        <div className="rounded-t-[3rem] bg-cream p-4">
          <div className="overflow-hidden rounded-full bg-lime py-5 shadow-[0_5px_0_rgb(0_0_0/0.12)]">
            <motion.div
              className="flex w-max whitespace-nowrap font-display text-2xl md:text-4xl"
              animate={{ x: ["0%", "-50%"] }}
              transition={{ duration: 20, ease: "linear", repeat: Infinity }}
            >
              {[0, 1].map((i) => (
                <span key={i}>{"PLAY NOW  \u2022  ".repeat(6)}</span>
              ))}
            </motion.div>
          </div>
        </div>
      </section>

      <section id="games" className="bg-cream px-4 py-12 md:px-12">
        <h2 className="m-0 mb-8 text-center font-display text-3xl font-normal text-purple md:text-5xl">
          PICK A GAME
        </h2>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {games.map(([title, action], i) => (
            <motion.article key={title} onClick={() => { if (i === 0) location.assign(matchMedia("(pointer: coarse)").matches ? "/?online=1" : "/?host=1&game=tilt"); if (i === 3) location.assign(matchMedia("(pointer: coarse)").matches ? "/?online=1" : "/?host=1&game=shake"); if (i === 4) location.assign(matchMedia("(pointer: coarse)").matches ? "/?online=1" : "/?host=1&game=tug"); if (i === 5) location.assign(matchMedia("(pointer: coarse)").matches ? "/?online=1" : "/?host=1&game=duel"); if (i === 1) location.assign(matchMedia("(pointer: coarse)").matches ? "/?online=1" : "/?host=1&game=bomb"); }} style={{ cursor: (i < 2 || i === 3 || i === 4 || i === 5) ? "pointer" : "default" }} whileHover={{ y: -8 }} className="relative h-72 overflow-hidden rounded-[2.5rem]">
              <Scene hue={(i * 55) % 360} />
              <div className="absolute inset-x-3 bottom-3 rounded-full bg-cream px-6 py-3 shadow-[0_5px_0_rgb(0_0_0/0.15)]">
                <h3 className="m-0 text-xl font-bold">{title}</h3>
                <p className="m-0">{action}. {(i < 2 || i === 3 || i === 4 || i === 5) ? "Play now!" : "Coming soon."}</p>
              </div>
            </motion.article>
          ))}
        </div>
      </section>
    </main>
  );
}










