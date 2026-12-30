let muted = false;
export const toggleMute = () => (muted = !muted);

export function createSound() {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.connect(ctx.destination);
  const wake = () => void ctx.resume();
  window.addEventListener("pointerdown", wake);

  const hum = ctx.createOscillator();
  const humVolume = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  hum.type = "sawtooth";
  filter.frequency.value = 300;
  humVolume.gain.value = 0;
  hum.connect(filter).connect(humVolume).connect(master);
  hum.start();
  let lastDistance = 0;

  function tone(from: number, to: number, length: number, delay = 0, type: OscillatorType = "sine") {
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const volume = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + length);
    volume.gain.setValueAtTime(0.12, start);
    volume.gain.exponentialRampToValueAtTime(0.001, start + length);
    osc.connect(volume).connect(master);
    osc.start(start);
    osc.stop(start + length);
  }

  return {
    engine(speed: number, distance: number) {
      master.gain.value = muted ? 0 : 1;
      const moving = distance !== lastDistance;
      lastDistance = distance;
      hum.frequency.setTargetAtTime(45 + speed * 3, ctx.currentTime, 0.1);
      humVolume.gain.setTargetAtTime(moving ? 0.04 : 0, ctx.currentTime, 0.1);
    },
    coin() {
      tone(988, 990, 0.1);
      tone(1319, 1320, 0.2, 0.08);
    },
    boom: () => tone(180, 40, 0.8, 0, "square"), boost: () => tone(200, 900, 0.5, 0, "triangle"),
    lap() {
      tone(660, 661, 0.15);
      tone(880, 881, 0.25, 0.15);
    },
    win: () => [523, 659, 784, 1047].forEach((note, i) => tone(note, note + 1, 0.4, i * 0.18, "triangle")),
    close() {
      window.removeEventListener("pointerdown", wake);
      void ctx.close();
    },
  };
}

