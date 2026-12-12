// Small synthesized sound effects (Web Audio), so no audio assets are needed.

let ctx: AudioContext | null = null;
let enabled = true;

export function setSoundEnabled(value: boolean) {
  enabled = value;
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, duration: number, type: OscillatorType = "sine", gain = 0.18) {
  const a = audio();
  if (!a) return;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t = a.currentTime + start;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(g).connect(a.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

export const sounds = {
  correct() {
    if (!enabled) return;
    tone(784, 0, 0.12, "triangle");
    tone(1175, 0.09, 0.22, "triangle");
  },
  wrong() {
    if (!enabled) return;
    tone(220, 0, 0.18, "square", 0.08);
    tone(185, 0.12, 0.25, "square", 0.08);
  },
  tap() {
    if (!enabled) return;
    tone(600, 0, 0.05, "sine", 0.08);
  },
  complete() {
    if (!enabled) return;
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.3, "triangle"));
  },
  chest() {
    if (!enabled) return;
    [880, 1109, 1319, 1760].forEach((f, i) => tone(f, i * 0.06, 0.2, "sine", 0.12));
  },
};
