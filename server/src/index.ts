import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";

const PORT = Number(process.env.PORT) || 3000;

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer);

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/", (_req, res) => {
  res.send(`
    <body style="margin:0;height:100vh;display:grid;place-items:center;background:#FFFDF7;color:#20233D;font-family:sans-serif">
      <h1>Phone Party server is running 🎉</h1>
    </body>
  `);
});

io.on("connection", (socket) => {
  console.log("Connected:", socket.id);
  socket.on("disconnect", () => console.log("Disconnected:", socket.id));
});

httpServer.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});