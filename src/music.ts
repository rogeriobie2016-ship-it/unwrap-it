// The jukebox: old carols that belong to everybody, played by four tiny synthesized bands.
// No audio files. Notes are written as note:beats, so "E4:2" is an E that lasts two beats.
import { desk } from './audio';

export interface Carol {
  title: string;
  /** Beats in a bar. Each entry of `chords` covers one bar. */
  bar: number;
  /** Beats before the first bar. */
  pickup: number;
  chords: string;
  melody: string;
}

export const CAROLS: Record<string, Carol> = {
  jingle: {
    title: 'Jingle Bells',
    bar: 4,
    pickup: 0,
    chords: 'C C C F F G G C C C C F F G G C C C C C F C D G C C C C F C G C',
    melody: `G3:1 E4:1 D4:1 C4:1 G3:3 G3:.5 G3:.5 G3:1 E4:1 D4:1 C4:1 A3:4 A3:1 F4:1 E4:1 D4:1 B3:4 G4:1 G4:1 F4:1 D4:1 E4:4
      G3:1 E4:1 D4:1 C4:1 G3:4 G3:1 E4:1 D4:1 C4:1 A3:3 A3:1 A3:1 F4:1 E4:1 D4:1 G4:1 G4:1 G4:1 G4:1 A4:1 G4:1 F4:1 D4:1 C4:2 G4:2
      E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4 F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5 E4:1 D4:1 D4:1 E4:1 D4:2 G4:2
      E4:1 E4:1 E4:2 E4:1 E4:1 E4:2 E4:1 G4:1 C4:1.5 D4:.5 E4:4 F4:1 F4:1 F4:1.5 F4:.5 F4:1 E4:1 E4:1 E4:.5 E4:.5 G4:1 G4:1 F4:1 D4:1 C4:4`,
  },
  deck: {
    title: 'Deck the Halls',
    bar: 4,
    pickup: 0,
    chords: 'C C G C C C G C G C G G C C F C',
    melody: `G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4:1 B3:1 C4:2
      G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4:1 B3:1 C4:2
      D4:1.5 E4:.5 F4:1 D4:1 E4:1.5 F4:.5 G4:1 D4:1 E4:.5 F#4:.5 G4:1 A4:.5 B4:.5 C5:1 B4:1 A4:1 G4:2
      G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 A4:.5 A4:.5 A4:.5 A4:.5 G4:1.5 F4:.5 E4:1 D4:1 C4:2`,
  },
  wish: {
    title: 'We Wish You a Merry Christmas',
    bar: 3,
    pickup: 1,
    chords: 'C F D G E Am G C C G D G C C G C',
    melody: `G4:1 C5:1 C5:.5 D5:.5 C5:.5 B4:.5 A4:1 A4:1 A4:1 D5:1 D5:.5 E5:.5 D5:.5 C5:.5 B4:1 G4:1 G4:1
      E5:1 E5:.5 F5:.5 E5:.5 D5:.5 C5:1 A4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:2 G4:1
      C5:1 C5:1 C5:1 B4:2 B4:1 C5:1 B4:1 A4:1 G4:2 D5:1 E5:1 D5:1 C5:1 G5:1 G4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:2`,
  },
  joy: {
    title: 'Joy to the World',
    bar: 2,
    pickup: 0,
    chords: 'C C G C F G C C C C C C C G G C C G C C',
    melody: `C5:1 B4:.75 A4:.25 G4:1.5 F4:.5 E4:1 D4:1 C4:1.5 G4:.5 A4:1.5 A4:.5 B4:1.5 B4:.5 C5:1.5 C5:.5
      C5:.5 B4:.5 A4:.5 G4:.5 G4:.75 F4:.25 E4:.5 C5:.5 C5:.5 B4:.5 A4:.5 G4:.5 G4:.75 F4:.25 E4:.5 E4:.5
      E4:.5 E4:.5 E4:.5 E4:.25 F4:.25 G4:1.5 F4:.25 E4:.25 D4:.5 D4:.5 D4:.5 D4:.25 E4:.25 F4:1.5 E4:.25 D4:.25
      C4:.5 C5:1 A4:.5 G4:.75 F4:.25 E4:.5 F4:.5 E4:1 D4:1 C4:2 R:2`,
  },
  silent: {
    title: 'Silent Night',
    bar: 3,
    pickup: 0,
    chords: 'C C C C G G C C F F C C F F C C G G C C C G C C',
    melody: `G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3
      A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3
      D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1 G4:1 E4:1 G4:1.5 F4:.5 D4:1 C4:3 R:3`,
  },
  tree: {
    title: 'O Christmas Tree',
    bar: 3,
    pickup: 0.5,
    chords: 'C C G C C G G C C C G C',
    melody: `G3:.5 C4:.75 C4:.25 C4:1.5 D4:.5 E4:.75 E4:.25 E4:1.5 E4:.5 D4:.5 E4:.5 F4:1 B3:1 D4:1 C4:1 R:.5 G4:.5
      G4:.5 E4:.5 A4:1.5 G4:.5 G4:.75 F4:.25 F4:1.5 F4:.5 F4:.5 D4:.5 G4:1.5 F4:.5 F4:.75 E4:.25 E4:1.5 G3:.5
      C4:.75 C4:.25 C4:1.5 D4:.5 E4:.75 E4:.25 E4:1.5 E4:.5 D4:.5 E4:.5 F4:1 B3:1 D4:1 C4:1.5`,
  },
  nicholas: {
    title: 'Jolly Old Saint Nicholas',
    bar: 4,
    pickup: 0,
    chords: 'C G Am C F C G G C G Am C F C G C',
    melody: `E4:1 E4:1 E4:1 E4:1 D4:1 D4:1 D4:2 C4:1 C4:1 C4:1 C4:1 E4:4 A3:1 A3:1 A3:1 A3:1 G3:1 G3:1 C4:2 D4:1 C4:1 D4:1 E4:1 D4:4
      E4:1 E4:1 E4:1 E4:1 D4:1 D4:1 D4:2 C4:1 C4:1 C4:1 C4:1 E4:4 A3:1 A3:1 A3:1 A3:1 G3:1 G3:1 C4:2 D4:1 C4:1 D4:1 E4:1 C4:4`,
  },
  wenceslas: {
    title: 'Good King Wenceslas',
    bar: 4,
    pickup: 0,
    chords: 'C C F C C C F C C C F C G G C F C',
    melody: `C4:1 C4:1 C4:1 D4:1 C4:1 C4:1 G3:2 A3:1 G3:1 A3:1 B3:1 C4:2 C4:2 C4:1 C4:1 C4:1 D4:1 C4:1 C4:1 G3:2 A3:1 G3:1 A3:1 B3:1 C4:2 C4:2
      G4:1 F4:1 E4:1 D4:1 E4:1 D4:1 C4:2 A3:1 G3:1 A3:1 B3:1 C4:2 C4:2 G3:1 G3:1 A3:1 B3:1 C4:1 C4:1 D4:2 G4:1 F4:1 E4:1 D4:1 C4:2 F4:2 C4:4`,
  },
  bells: {
    title: 'Carol of the Bells',
    bar: 3,
    pickup: 0,
    chords: 'Am Am F F C C E E Am Am F F C C E E Am Am Dm Dm C C E E Am Am Am Am',
    melody: [
      'C5:1 B4:.5 C5:.5 A4:1 '.repeat(8),
      'E5:1 D5:.5 E5:.5 C5:1 '.repeat(8),
      'A5:1 G5:.5 A5:.5 E5:1 '.repeat(2),
      'F5:1 E5:.5 F5:.5 D5:1 '.repeat(2),
      'E5:1 D5:.5 E5:.5 C5:1 '.repeat(2),
      'B4:1 C5:.5 D5:.5 E5:1 '.repeat(2),
      'C5:1 B4:.5 C5:.5 A4:1 '.repeat(4),
    ].join(''),
  },
};

export interface Playlist {
  id: string;
  name: string;
  note: string;
  bpm: number;
  songs: string[];
}
export const PLAYLISTS: Playlist[] = [
  { id: 'fire', name: 'By the Fire', note: 'A music box and a warm blanket', bpm: 92, songs: ['tree', 'silent', 'deck', 'nicholas', 'bells', 'joy'] },
  { id: 'disco', name: 'Santa’s Disco', note: 'Jingle Bells, but the elves are sweating', bpm: 168, songs: ['jingle', 'deck', 'joy', 'wish', 'nicholas', 'wenceslas'] },
  { id: 'bit', name: '8-Bit North Pole', note: 'Press Start to unwrap', bpm: 176, songs: ['bells', 'jingle', 'wish', 'wenceslas', 'deck', 'joy'] },
  { id: 'kazoo', name: 'The Kazoo Choir', note: 'We are so sorry', bpm: 138, songs: ['jingle', 'wish', 'joy', 'tree', 'deck', 'silent'] },
];

const STEP: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** "F#4" to a MIDI number. Null is a rest. */
export function pitch(name: string): number | null {
  const m = /^([A-G])(#|b)?(\d)$/.exec(name);
  return m && STEP[m[1]!]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (Number(m[3]) + 1) * 12;
}
export function parseMelody(text: string): { at: number; beats: number; note: number | null }[] {
  let at = 0;
  return text
    .trim()
    .split(/\s+/)
    .map((token) => {
      const [name, beats] = token.split(':');
      const n = { at, beats: Number(beats), note: pitch(name!) };
      at += n.beats;
      return n;
    });
}
const chordNotes = (name: string) => {
  const root = STEP[name[0]!]!;
  return [root, root + (name.endsWith('m') ? 3 : 4), root + 7];
};
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

let bus: GainNode | null = null;
let events: { at: number; play: (t: number) => void }[] = [];
let cursor = 0;
let startedAt = 0;
let length = 0;
let timer = 0;
let track = 0;
let list = PLAYLISTS[0]!;
let on = true;
let held = false;
let quiet = 1;
let changed: () => void = () => {};

const VOLUME = 0.34;

interface Sound {
  attack?: number;
  detune?: number;
  vibrato?: number;
  filter?: [BiquadFilterType, freq: number, q: number];
  /** Fades like something that was struck. */
  ring?: boolean;
}
function voice(type: OscillatorType, midi: number, t: number, len: number, vol: number, o: Sound = {}) {
  const { ctx } = desk()!;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = hz(midi);
  osc.detune.value = o.detune ?? 0;
  const attack = o.attack ?? 0.006;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  if (o.ring) g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  else {
    g.gain.setValueAtTime(vol, Math.max(t + attack, t + len - 0.04));
    g.gain.linearRampToValueAtTime(0.0001, t + Math.max(len, attack + 0.02));
  }
  if (o.vibrato) {
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 6.2;
    depth.gain.value = o.vibrato;
    lfo.connect(depth).connect(osc.detune);
    lfo.start(t);
    lfo.stop(t + len + 0.02);
  }
  if (o.filter) {
    const f = ctx.createBiquadFilter();
    f.type = o.filter[0];
    f.frequency.value = o.filter[1];
    f.Q.value = o.filter[2];
    osc.connect(f).connect(g);
  } else osc.connect(g);
  g.connect(bus!);
  osc.start(t);
  osc.stop(t + len + 0.04);
}

function drum(t: number, len: number, vol: number, freq: number, type: BiquadFilterType = 'highpass') {
  const { ctx, noise } = desk()!;
  const s = ctx.createBufferSource();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  s.buffer = noise;
  f.type = type;
  f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(bus!);
  s.start(t, Math.random() * 0.5, len + 0.02);
}

function kick(t: number) {
  const { ctx } = desk()!;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.frequency.setValueAtTime(150, t);
  osc.frequency.exponentialRampToValueAtTime(44, t + 0.11);
  g.gain.setValueAtTime(0.85, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  osc.connect(g).connect(bus!);
  osc.start(t);
  osc.stop(t + 0.25);
}

interface Band {
  lead: (n: number, t: number, len: number) => void;
  chord: (c: number[], beat: number, t: number, spb: number, bar: number) => void;
  beat: (beat: number, t: number, spb: number) => void;
}
const BANDS: Record<string, Band> = {
  fire: {
    lead: (n, t, len) => {
      voice('sine', n + 12, t, Math.max(1.3, len * 1.6), 0.3, { ring: true });
      voice('sine', n + 31, t, 0.5, 0.06, { ring: true });
      voice('triangle', n, t, Math.max(1, len), 0.1, { ring: true });
    },
    chord: (c, beat, t, spb, bar) => {
      if (beat === 0) {
        c.forEach((n) => voice('triangle', 48 + n, t, spb * bar * 1.05, 0.055, { attack: 0.35, filter: ['lowpass', 700, 0.4] }));
        voice('sine', 36 + c[0]!, t, spb * bar, 0.2, { ring: true });
      }
      voice('sine', 60 + c[beat % 3]!, t, 1.1, 0.11, { ring: true });
    },
    // the fireplace in the room
    beat: (_beat, t, spb) => {
      if (Math.random() < 0.55) drum(t + Math.random() * spb, 0.02 + Math.random() * 0.03, 0.1, 1800 + Math.random() * 2000, 'bandpass');
    },
  },
  disco: {
    lead: (n, t, len) => {
      const l = Math.max(0.1, len * 0.86);
      for (const detune of [-9, 9]) voice('sawtooth', n + 12, t, l, 0.12, { detune, filter: ['lowpass', 2600, 1.4] });
      voice('square', n, t, l, 0.05);
    },
    chord: (c, beat, t, spb) => {
      voice('sawtooth', 36 + c[0]!, t, spb * 0.45, 0.28, { filter: ['lowpass', 520, 4] });
      voice('sawtooth', 48 + c[0]!, t + spb / 2, spb * 0.36, 0.2, { filter: ['lowpass', 700, 4] });
      if (beat % 2) c.forEach((n) => voice('square', 60 + n, t, 0.09, 0.05, { ring: true }));
    },
    beat: (beat, t, spb) => {
      kick(t);
      drum(t + spb / 2, 0.06, 0.22, 7800);
      if (beat % 2) drum(t, 0.14, 0.32, 1700, 'bandpass');
      for (const k of [0, 0.5]) drum(t + spb * k, 0.04, 0.07, 10500);
    },
  },
  bit: {
    lead: (n, t, len) => voice('square', n + 12, t, Math.max(0.07, len * 0.8), 0.13),
    chord: (c, _beat, t, spb) => {
      for (let i = 0; i < 4; i++) voice('square', 60 + c[i % 3]! + (i === 3 ? 12 : 0), t + (i * spb) / 4, spb * 0.2, 0.035);
      voice('triangle', 36 + c[0]!, t, spb * 0.42, 0.4);
      voice('triangle', 48 + c[0]!, t + spb / 2, spb * 0.3, 0.3);
    },
    beat: (beat, t) => (beat % 2 ? drum(t, 0.1, 0.16, 2400) : drum(t, 0.04, 0.08, 8000)),
  },
  kazoo: {
    lead: (n, t, len) => {
      // three singers who agree on the song, roughly
      const singers: [detune: number, late: number, up: number][] = [[-18, 0.012, 12], [6, 0, 12], [31, 0.03, 0]];
      for (const [detune, late, up] of singers)
        voice('sawtooth', n + up, t + late, Math.max(0.1, len * 0.9), 0.13, { detune, vibrato: 22, attack: 0.03, filter: ['bandpass', 1150, 1.6] });
    },
    chord: (c, beat, t, spb) => {
      if (beat % 2 === 0) voice('triangle', 36 + (beat % 4 ? c[2]! - 12 : c[0]!), t, spb * 0.6, 0.5, { attack: 0.02 });
      else c.forEach((n) => voice('sawtooth', 60 + n, t, spb * 0.24, 0.05, { filter: ['bandpass', 900, 1.5] }));
    },
    beat: (beat, t) => drum(t, 0.05, beat % 2 ? 0.14 : 0.06, 3200, 'bandpass'),
  },
};

const playing = () => CAROLS[list.songs[track % list.songs.length]!]!;

function load() {
  const song = playing();
  const band = BANDS[list.id]!;
  const spb = 60 / list.bpm;
  const bars = song.chords.split(' ');
  events = [];
  for (const n of parseMelody(song.melody)) if (n.note !== null) events.push({ at: n.at * spb, play: (t) => band.lead(n.note!, t, n.beats * spb) });
  bars.forEach((name, i) => {
    const c = chordNotes(name);
    for (let b = 0; b < song.bar; b++) {
      events.push({
        at: (song.pickup + i * song.bar + b) * spb,
        play: (t) => {
          band.chord(c, b, t, spb, song.bar);
          band.beat(b, t, spb);
        },
      });
    }
  });
  events.sort((a, b) => a.at - b.at);
  length = (song.pickup + (bars.length + 1) * song.bar) * spb;
  cursor = 0;
}

function pump() {
  const d = desk();
  if (!d || !bus || d.ctx.state !== 'running') return;
  const now = d.ctx.currentTime;
  while (cursor < events.length && startedAt + events[cursor]!.at < now + 0.35) {
    const e = events[cursor++]!;
    // after a pause in the timers, old notes are dropped instead of all playing at once
    if (startedAt + e.at > now - 0.05) e.play(Math.max(now, startedAt + e.at));
  }
  if (now > startedAt + length) {
    track++;
    begin();
  }
}

function begin() {
  const d = desk();
  if (!d || !on || held) return;
  if (!bus) {
    bus = d.ctx.createGain();
    bus.gain.value = VOLUME * quiet;
    bus.connect(d.out);
  }
  load();
  startedAt = d.ctx.currentTime + 0.12;
  clearInterval(timer);
  timer = window.setInterval(pump, 90);
  changed();
}

function halt() {
  clearInterval(timer);
  timer = 0;
  // cut the notes that are already lined up
  const old = bus;
  const d = desk();
  if (old && d) {
    old.gain.setTargetAtTime(0, d.ctx.currentTime, 0.05);
    setTimeout(() => old.disconnect(), 500);
  }
  bus = null;
}

export const jukebox = {
  get on() {
    return on;
  },
  get list() {
    return list;
  },
  get song() {
    return playing().title;
  },
  onChange(fn: () => void) {
    changed = fn;
  },
  /** Call after every gesture: the first one is when the browser lets sound start. */
  wake() {
    if (on && !held && !timer) begin();
  },
  set(yes: boolean) {
    on = yes;
    halt();
    begin();
    changed();
  },
  play(id: string, from = 0) {
    list = PLAYLISTS.find((p) => p.id === id) ?? PLAYLISTS[0]!;
    track = from;
    halt();
    begin();
    changed();
  },
  next() {
    track++;
    halt();
    begin();
    changed();
  },
  /** Somebody else has the floor: Spotify, Apple Music, YouTube or the microphone. */
  hold(yes: boolean) {
    if (held === yes) return;
    held = yes;
    halt();
    begin();
  },
  /** 1 is normal, 0 is the pause before the joke. */
  duck(level: number) {
    quiet = level;
    const d = desk();
    if (bus && d) bus.gain.setTargetAtTime(VOLUME * level, d.ctx.currentTime, 0.06);
  },
};
