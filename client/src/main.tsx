import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "framer-motion";
import App from "./App";
import Host from "./screens/host/Host";
import Player from "./screens/player/Player";
import "./theme/theme.css";

const params = new URLSearchParams(location.search);
const room = params.get("room")?.toUpperCase();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      {params.has("host") ? <Host /> : room ? <Player code={room} /> : <App />}
    </MotionConfig>
  </StrictMode>
);
