import { useEffect, useState } from "react";
import type { Socket } from "socket.io-client";

type Props = { socket: Socket; players: { id: string; name: string; colour: string }[] };

export default function TiltHost({ socket, players }: Props) {
  const [steer, setSteer] = useState<Record<string, number>>({});

  useEffect(() => {
    const read = (d: { id: string; steer: number }) => setSteer((old) => ({ ...old, [d.id]: d.steer }));
    socket.on("game:input", read);
    return () => {
      socket.off("game:input", read);
    };
  }, [socket]);

  return (
    <div className="sunburst fixed inset-0 z-40 flex flex-col items-center gap-6 overflow-auto p-6">
      <h1 className="pop-title m-0 font-display text-3xl font-normal md:text-5xl">TILT TEST</h1>
      {players.map((p) => (
        <div key={p.id} className="w-full max-w-3xl">
          <p className="m-0 text-2xl font-bold">{p.name}</p>
          <div className="relative h-14 rounded-full bg-cream px-7">
            <div className="relative h-full">
              <span className="absolute top-1 -ml-6 size-12 rounded-full" style={{ background: p.colour, left: `${50 + (steer[p.id] ?? 0) * 50}%` }} />
            </div>
          </div>
        </div>
      ))}
      <button onClick={() => socket.emit("game:end")} className="rounded-xl bg-lime px-8 py-3 text-xl font-bold text-ink">
        End game
      </button>
    </div>
  );
}
