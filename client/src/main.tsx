import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "framer-motion";
import App from "./App";
import Host from "./screens/host/Host";
import Player from "./screens/player/Player";
import "./theme/theme.css";

import CreateOnline from "./screens/player/CreateOnline"; const params = new URLSearchParams(location.search);
const room = params.get("room")?.toUpperCase();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      {params.has("host") ? <Host /> : room ? <Player code={room} /> : params.has("online") ? <CreateOnline /> : <><App /><a href="/?online=1" className="fixed bottom-4 right-4 z-20 rounded-full bg-lime px-6 py-3 text-xl font-bold text-ink">Play online</a></>}
    </MotionConfig>
  </StrictMode>
);


