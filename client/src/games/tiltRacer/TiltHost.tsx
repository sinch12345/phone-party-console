import { useEffect, useRef } from "react";
import * as Phaser from "phaser";
import type { Socket } from "socket.io-client";

type Racer = { id: string; name: string; colour: string };
type Car = Racer & { body: Phaser.GameObjects.Container; label: Phaser.GameObjects.Text; speed: number; idx: number; total: number };

const PTS = [[200,140],[420,110],[560,220],[720,230],[860,110],[1080,130],[1170,300],[1040,390],[1150,540],[1020,630],[800,590],[660,450],[520,450],[420,610],[220,600],[130,450],[260,360],[120,260]];
const LAPS = 3;

function buildPath() {
  const n = PTS.length;
  const path: Phaser.Math.Vector2[] = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => PTS[(i + k + n) % n]);
    for (let s = 0; s < 30; s++) {
      const t = s / 30;
      path.push(new Phaser.Math.Vector2(Phaser.Math.CatmullRom(t, a[0], b[0], c[0], d[0]), Phaser.Math.CatmullRom(t, a[1], b[1], c[1], d[1])));
    }
  }
  return path;
}

function createRace(players: Racer[], steer: Record<string, number>) {
  return class Race extends Phaser.Scene {
    path = buildPath();
    cars: Car[] = [];
    board!: Phaser.GameObjects.Text;
    winner = "";

    nearest(x: number, y: number) {
      let idx = 0;
      let best = Infinity;
      this.path.forEach((p, i) => {
        const d = (p.x - x) ** 2 + (p.y - y) ** 2;
        if (d < best) { best = d; idx = i; }
      });
      return { idx, dist: Math.sqrt(best) };
    }

    create() {
      const g = this.add.graphics();
      const path = this.path;
      const N = path.length;
      g.fillStyle(0x55d6a0).fillRect(0, 0, 1280, 720);

      const random = new Phaser.Math.RandomDataGenerator(["candy"]);
      for (let i = 0; i < 260; i++) {
        const x = random.between(20, 1260);
        const y = random.between(20, 700);
        if (this.nearest(x, y).dist < 85) continue;
        const r = random.between(9, 22);
        g.fillStyle(0x20233d, 0.2).fillCircle(x + 7, y + 9, r);
        g.fillStyle(random.pick([0x2fae6e, 0x3cc47c, 0x2fae6e, 0xb69cff])).fillCircle(x, y, r);
        g.fillStyle(0xfffdf7, 0.35).fillCircle(x - r / 3, y - r / 3, r / 3);
      }

      path.forEach((p, i) => g.fillStyle(Math.floor(i / 6) % 2 ? 0xff5c5c : 0xffd43b).fillCircle(p.x, p.y, 54));
      path.forEach((p) => g.fillStyle(0x34406e).fillCircle(p.x, p.y, 45));
      g.lineStyle(4, 0xfffdf7, 0.9);
      for (let i = 0; i < N; i += 10) g.lineBetween(path[i].x, path[i].y, path[(i + 4) % N].x, path[(i + 4) % N].y);

      const dir = path[1].clone().subtract(path[0]).normalize();
      for (let row = 0; row < 2; row++) {
        for (let col = -4; col < 4; col++) {
          g.fillStyle((row + col) % 2 ? 0xffd43b : 0xfffdf7);
          g.fillRect(path[0].x + row * 11 - 11, path[0].y + col * 11, 11, 11);
        }
      }

      [[350,300],[960,250],[880,460],[310,480],[640,620],[640,90]].forEach(([x, y]) => {
        if (this.nearest(x, y).dist < 90) return;
        g.fillStyle(0x20233d, 0.2).fillCircle(x + 9, y + 11, 34);
        for (let k = 0; k < 8; k++) {
          g.fillStyle(k % 2 ? 0xfffdf7 : 0xff5c5c).slice(x, y, 34, (k * Math.PI) / 4, ((k + 1) * Math.PI) / 4).fillPath();
        }
        g.fillStyle(0xffd43b).fillCircle(x, y, 7);
      });

      [[40, 40], [1230, 50], [1240, 680]].forEach(([x, y], i) => {
        const cloud = this.add.graphics().fillStyle(0xfffdf7, 0.95);
        cloud.fillCircle(x, y, 40).fillCircle(x + 36, y + 10, 30).fillCircle(x - 36, y + 12, 28);
        cloud.setDepth(5);
        this.tweens.add({ targets: cloud, x: 24, yoyo: true, repeat: -1, duration: 3000 + i * 700 });
      });

      const angle = Math.atan2(dir.y, dir.x);
      players.forEach((p, i) => {
        const start = (N - 8 - Math.floor(i / 2) * 7) % N;
        const side = i % 2 ? 19 : -19;
        const x = path[start].x - dir.y * side;
        const y = path[start].y + dir.x * side;
        const art = this.add.graphics();
        art.fillStyle(0x000000, 0.25).fillRoundedRect(-17, -8, 40, 24, 9);
        art.fillStyle(0x20233d).fillRect(-16, -15, 11, 30).fillRect(7, -15, 11, 30);
        art.fillStyle(Phaser.Display.Color.HexStringToColor(p.colour).color).fillRoundedRect(-21, -12, 42, 24, 10);
        art.lineStyle(3, 0xfffdf7).strokeRoundedRect(-21, -12, 42, 24, 10);
        art.fillStyle(0x72ddf7).fillRoundedRect(1, -8, 10, 16, 3);
        const body = this.add.container(x, y, [art]).setRotation(angle).setDepth(2);
        const label = this.add.text(x, y, p.name, { fontFamily: "Fredoka", fontSize: "18px", color: "#20233D", backgroundColor: "#FFFDF7", padding: { x: 5, y: 1 } }).setOrigin(0.5).setDepth(3);
        this.cars.push({ ...p, body, label, speed: 0, idx: start, total: start - N });
      });

      this.board = this.add.text(14, 90, "", { fontFamily: "Fredoka", fontSize: "22px", color: "#20233D", backgroundColor: "#FFFDF7", padding: { x: 12, y: 8 } }).setDepth(6);
    }

    update(_time: number, delta: number) {
      if (this.winner) return;
      const dt = Math.min(delta, 50) / 1000;
      const N = this.path.length;
      for (const car of this.cars) {
        const { body } = car;
        const near = this.nearest(body.x, body.y);
        const onRoad = near.dist < 52;
        car.speed += ((onRoad ? 170 : 70) - car.speed) * Math.min(1, dt * 3);
        body.rotation += (steer[car.id] ?? 0) * 2.8 * dt;
        body.x = Phaser.Math.Clamp(body.x + Math.cos(body.rotation) * car.speed * dt, 20, 1260);
        body.y = Phaser.Math.Clamp(body.y + Math.sin(body.rotation) * car.speed * dt, 20, 700);
        car.label.setPosition(body.x, body.y - 30);

        let step = (near.idx - car.idx + N) % N;
        if (step > N / 2) step -= N;
        if (onRoad && Math.abs(step) < 40) car.total += step;
        car.idx = near.idx;
        if (car.total >= LAPS * N && !this.winner) this.finish(car.name);
      }
      this.board.setText(this.cars.map((c) => `${c.name}  Lap ${Phaser.Math.Clamp(Math.floor(c.total / N) + 1, 1, LAPS)}/${LAPS}`));
    }

    finish(name: string) {
      this.winner = name;
      for (let i = 0; i < 150; i++) {
        const bit = this.add.rectangle(Phaser.Math.Between(0, 1280), -20, 12, 18, Phaser.Utils.Array.GetRandom([0xffd43b, 0xff5c5c, 0xb69cff, 0xfffdf7, 0x3454d1])).setDepth(8);
        this.tweens.add({ targets: bit, y: 760, angle: 540, duration: Phaser.Math.Between(1500, 3500), repeat: -1, delay: i * 10 });
      }
      this.add.text(640, 360, `${name} wins!`, { fontFamily: "Fredoka", fontSize: "90px", fontStyle: "bold", color: "#FFD43B", stroke: "#3454D1", strokeThickness: 18 }).setOrigin(0.5).setDepth(9);
    }
  };
}

export default function TiltHost({ socket, players }: { socket: Socket; players: Racer[] }) {
  const box = useRef<HTMLDivElement>(null);
  const roster = useRef(players);

  useEffect(() => {
    const steer: Record<string, number> = {};
    const read = (d: { id: string; steer: number }) => (steer[d.id] = d.steer);
    socket.on("game:input", read);
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: box.current!,
      width: 1280,
      height: 720,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: createRace(roster.current, steer),
    });
    return () => {
      socket.off("game:input", read);
      game.destroy(true);
    };
  }, [socket]);

  return (
    <div className="fixed inset-0 z-40 bg-[#55D6A0]">
      <div ref={box} className="h-full w-full" />
      <button onClick={() => socket.emit("game:end")} className="absolute right-4 top-4 rounded-xl border-4 border-[#3454D1] bg-[#FFD43B] px-6 py-2 text-xl font-bold text-[#3454D1]">
        End race
      </button>
    </div>
  );
}
