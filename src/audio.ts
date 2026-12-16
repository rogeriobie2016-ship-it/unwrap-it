// Every sound is synthesized with WebAudio. No files.
let ctx: AudioContext | null = null;
let out: GainNode;
let noise: AudioBuffer;
let muted = false;

/** Call inside a tap or click: browsers only start audio from a gesture. */
export function wakeAudio() {
  if (!ctx) {
    try {
      ctx = new AudioContext();
    } catch {
      return;
    }
    out = ctx.createGain();
    out.gain.value = muted ? 0 : 0.5;
    const limiter = ctx.createDynamicsCompressor();
    out.connect(limiter).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running') void ctx.resume().catch(() => {});
}

/** Nobody is looking at the page. */
export function sleepAudio() {
  void ctx?.suspend().catch(() => {});
}

export function setMuted(m: boolean) {
  muted = m;
  if (ctx) out.gain.value = m ? 0 : 0.5;
}

/** For the jukebox, which plays through the same master volume. Null before the first gesture. */
export const desk = () => (ctx ? { ctx, out, noise } : null);

function tone(type: OscillatorType, freq: number, at: number, len: number, vol: number, bend?: (f: AudioParam, t: number) => void) {
  if (!ctx) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  bend?.(o.frequency, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + len + 0.05);
}

function hiss(at: number, len: number, vol: number, from: number, to: number, q = 1.5) {
  if (!ctx) return;
  const t = ctx.currentTime + at;
  const s = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  s.buffer = noise;
  f.type = 'bandpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random() * 0.5, len + 0.05);
}

export const sfx = {
  tap: () => tone('sine', 620, 0, 0.08, 0.16, (f, t) => f.exponentialRampToValueAtTime(880, t + 0.06)),
  hover: () => tone('sine', 940, 0, 0.04, 0.05),
  /** Something knocking about inside the box. */
  rattle: (strength = 1) => {
    tone('triangle', 150 + Math.random() * 90, 0, 0.07, 0.3 * strength);
    hiss(0, 0.05, 0.18 * strength, 1800, 900);
  },
  rip: () => {
    for (let i = 0; i < 5; i++) hiss(i * 0.045, 0.07, 0.35, 2400 + i * 700, 5200 + i * 500, 0.8);
  },
  pop: () => {
    tone('sine', 280, 0, 0.14, 0.55, (f, t) => f.exponentialRampToValueAtTime(1150, t + 0.05));
    hiss(0, 0.16, 0.4, 900, 4200, 0.6);
  },
  /** The spring. The pitch wobbles around while it settles, like a door stopper. */
  boing: () => {
    tone('triangle', 130, 0, 0.95, 0.5, (f, t) => {
      for (let i = 0; i < 26; i++) f.linearRampToValueAtTime(230 + Math.sin(i * 1.55) * 150 * Math.exp(-i / 9) - i * 3, t + 0.03 + i * 0.033);
    });
  },
  poke: () => tone('triangle', 220 + Math.random() * 160, 0, 0.22, 0.35, (f, t) => {
    f.exponentialRampToValueAtTime(620, t + 0.07);
    f.exponentialRampToValueAtTime(260, t + 0.2);
  }),
  sparkle: () => [1319, 1568, 2093, 2637].forEach((f, i) => tone('sine', f, 0.05 + i * 0.07, 0.4, 0.1)),
  /** Sleigh bells and a bell fanfare for the legendary ones. */
  fanfare: () => {
    const notes: [number, number][] = [[523, 0], [659, 0.13], [784, 0.26], [1047, 0.39], [784, 0.56], [1047, 0.7], [1319, 0.7], [1568, 0.7]];
    for (const [f, at] of notes) {
      tone('sine', f, at + 0.15, 1.1, 0.16);
      tone('sine', f * 2.76, at + 0.15, 0.35, 0.05);
    }
    for (let i = 0; i < 9; i++) hiss(0.15 + i * 0.11, 0.07, 0.16, 7200, 8400, 5);
  },
  /** The sparks on their way to the tree: chimes going up, then wherever they like. */
  trail: (seconds: number) => {
    const scale = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760, 2093, 2349, 2637];
    const n = Math.round(seconds * 9);
    for (let i = 0; i < n; i++) tone('sine', scale[Math.min(12, Math.floor((i / n) * 9 + Math.random() * 4))]!, 0.35 + (i / n) * seconds, 0.5, 0.045 + (i / n) * 0.05);
    hiss(0.35, seconds, 0.035, 3000, 9000, 2);
  },
  hoot: () => [0, 0.28].forEach((at) => tone('sine', 330, at, 0.24, 0.3, (f, t) => f.linearRampToValueAtTime(390, t + 0.1))),
  creak: () => tone('sawtooth', 90, 0, 0.7, 0.05, (f, t) => {
    for (let i = 0; i < 14; i++) f.linearRampToValueAtTime(90 + Math.random() * 130, t + i * 0.05);
  }),
  wind: () => {
    hiss(0, 2.6, 0.3, 380, 900, 3);
    hiss(0.5, 2.2, 0.22, 700, 420, 4);
  },
  boom: () => {
    tone('sine', 150, 0, 0.6, 0.7, (f, t) => f.exponentialRampToValueAtTime(34, t + 0.5));
    hiss(0, 0.5, 0.45, 1600, 180, 0.6);
  },
  growl: () => tone('sawtooth', 70, 0, 0.8, 0.22, (f, t) => {
    for (let i = 0; i < 20; i++) f.linearRampToValueAtTime(62 + (i % 2) * 26, t + i * 0.04);
  }),
  gong: () => [0, 0.5, 1, 1.5].forEach((at) => [220, 331, 552].forEach((f, i) => tone('sine', f, at, 1.4, 0.18 / (i + 1)))),
  gallop: () => {
    for (let i = 0; i < 12; i++) tone('triangle', 130 + (i % 3) * 22, i * 0.13 + (i % 3 === 2 ? 0.03 : 0), 0.06, 0.3);
  },
  plop: () => tone('sine', 300 + Math.random() * 260, 0, 0.12, 0.16, (f, t) => f.exponentialRampToValueAtTime(760, t + 0.09)),
  whoosh: () => hiss(0, 0.5, 0.16, 500, 3200, 0.9),
  aww: () => [392, 330, 262].forEach((f, i) => tone('triangle', f, i * 0.12, 0.22, 0.2)),
  love: () => [523, 659, 880].forEach((f, i) => tone('triangle', f, i * 0.08, 0.3, 0.2)),
};
