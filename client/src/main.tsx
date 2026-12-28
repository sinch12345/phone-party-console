import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "framer-motion";
import App from "./App";
import Host from "./screens/host/Host";
import "./theme/theme.css";

const params = new URLSearchParams(location.search);
const room = params.get("room");

function Page() {
  if (params.has("host")) return <Host />;
  if (room) {
    return (
      <main className="sunburst grid min-h-screen place-items-center p-6 text-center text-cream">
        <h1 className="pop-title font-display text-3xl font-normal">ROOM {room}</h1>
      </main>
    );
  }
  return <App />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <Page />
    </MotionConfig>
  </StrictMode>
);
