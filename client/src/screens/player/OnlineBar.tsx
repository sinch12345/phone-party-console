import { useEffect, useState } from "react";
import type { Socket } from "socket.io-client";

export default function OnlineBar({ socket, code, me, playing, onOnline }: { socket: Socket; code: string; me: object; playing: string; onOnline: () => void }) {
  const [host, setHost] = useState<boolean | null>(null);

  useEffect(() => {
    socket.emit("online:hello", code, (res: { host: boolean }) => {
      setHost(res.host);
      onOnline();
    });
  }, [me]);

  if (!host) return null;
  const style = "rounded-full bg-lime px-5 py-2 text-lg font-bold text-ink";
  return (
    <div className="fixed inset-x-0 top-2 z-[45] flex flex-wrap justify-center gap-3">
      {playing ? (
        <button className={style} onClick={() => socket.emit("online:end")}>End game</button>
      ) : (
        <>
          <button className={style} onClick={() => {
            const url = location.href;
            if (navigator.share) navigator.share({ url }).catch(() => {});
            else navigator.clipboard.writeText(url);
          }}>Invite friends</button>
          <button className={style} onClick={() => socket.emit("online:start", "tilt")}>Start race</button><button className={style} onClick={() => socket.emit("online:start", "bomb")}>Start bomb (2+)</button>
        </>
      )}
    </div>
  );
}



