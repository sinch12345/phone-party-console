import { useEffect } from "react";
import { io } from "socket.io-client";

export default function CreateOnline() {
  useEffect(() => {
    const socket = io();
    socket.on("connect", () => socket.emit("online:create", (code: string) => location.replace(`/?room=${code}`)));
    return () => {
      socket.disconnect();
    };
  }, []);
  return <main className="sunburst grid min-h-screen place-items-center text-2xl font-bold text-cream">Creating your online room...</main>;
}
