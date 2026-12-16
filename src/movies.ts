// Parody posters: the Christmas movie you would star in. Every background is drawn here with plain canvas
// shapes. Your photo goes in the middle, your name above the title.
import { BRAND, drawLogo, EVENT, HOUSE, SANS, wavyStar } from './brand';
import { drawQr } from './qr';

export interface Movie {
  id: string;
  title: string;
  tagline: string;
  /** The role, for the cast line: "LU as …" */
  role: string;
  /** Sky, ground and the ink of the title. */
  colors: [sky: string, ground: string, ink: string, glow: string];
  art: (c: CanvasRenderingContext2D, w: number, h: number) => void;
}

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const disc = (c: C, x: number, y: number, r: number, color: string) => {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
};
const poly = (c: C, pts: [number, number][], color: string) => {
  c.fillStyle = color;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
};
const rect = (c: C, x: number, y: number, w: number, h: number, color: string, r = 0) => {
  c.fillStyle = color;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
};
const rnd = (i: number) => {
  const s = Math.sin(i * 127.1 + 31.7) * 43758.5453;
  return s - Math.floor(s);
};
const snow = (c: C, w: number, h: number, n = 120, color = '#ffffff') => {
  c.save();
  for (let i = 0; i < n; i++) {
    c.globalAlpha = 0.25 + rnd(i) * 0.7;
    disc(c, rnd(i + 1) * w, rnd(i + 2) * h, 2 + rnd(i + 3) * 6, color);
  }
  c.restore();
};
const stars = (c: C, w: number, h: number, n = 90) => snow(c, w, h * 0.7, n, '#fff3cf');
const hills = (c: C, w: number, y: number, h: number, color: string, waves = 2, phase = 0) => {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, h);
  for (let x = 0; x <= w; x += 12) c.lineTo(x, y + Math.sin((x / w) * Math.PI * waves + phase) * 46);
  c.lineTo(w, h);
  c.fill();
};
const pineTree = (c: C, x: number, y: number, s: number, color: string) => {
  for (const k of [0, 1, 2]) poly(c, [[x, y - s * (1 - k * 0.22)], [x + s * (0.2 + k * 0.1), y - s * (0.55 - k * 0.24)], [x - s * (0.2 + k * 0.1), y - s * (0.55 - k * 0.24)]], color);
};
const bulbs = (c: C, x0: number, y0: number, x1: number, y1: number, sag: number, n: number, r = 11) => {
  const at = (t: number): [number, number] => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag];
  c.strokeStyle = 'rgba(0,0,0,0.55)';
  c.lineWidth = 4;
  c.beginPath();
  for (let t = 0; t <= 1.001; t += 0.05) c.lineTo(...at(t));
  c.stroke();
  const colors = ['#ffd54a', '#ff5d6c', '#6fd3ff', '#8be28b'];
  for (let i = 0; i <= n; i++) {
    const [x, y] = at(i / n);
    disc(c, x, y + r, r, colors[i % 4]!);
  }
};
const house = (c: C, x: number, y: number, w: number, h: number, wall: string, roof: string, lit = '#ffd76a') => {
  rect(c, x, y, w, h, wall);
  poly(c, [[x - w * 0.08, y + 4], [x + w / 2, y - h * 0.55], [x + w * 1.08, y + 4]], roof);
  for (const [i, j] of [[0.14, 0.18], [0.62, 0.18], [0.14, 0.58], [0.62, 0.58]] as const) {
    rect(c, x + w * i, y + h * j, w * 0.24, h * 0.24, lit, 4);
    rect(c, x + w * (i + 0.11), y + h * j, w * 0.02, h * 0.24, wall);
  }
};
const steam = (c: C, x: number, y: number, s: number) => {
  c.save();
  c.globalAlpha = 0.8;
  for (let i = 0; i < 7; i++) disc(c, x + i * s * 0.55 + Math.sin(i) * s * 0.2, y - i * s * 0.35, s * (0.35 + i * 0.1), '#ffffff');
  c.restore();
};

export const MOVIES: Movie[] = [
  {
    id: 'home-alone',
    title: 'Home Alone (Finally)',
    tagline: 'A family comedy. Without the family.',
    role: 'the one who locked the door',
    colors: ['#17264f', '#e8eefc', '#ffffff', '#ffd76a'],
    art: (c, w, h) => {
      stars(c, w, h);
      hills(c, w, h * 0.63, h, '#b9c8ee');
      house(c, w * 0.04, h * 0.36, w * 0.34, h * 0.28, '#8f2b2b', '#f4f7ff');
      house(c, w * 0.62, h * 0.36, w * 0.34, h * 0.28, '#8f2b2b', '#f4f7ff');
      bulbs(c, 0, h * 0.34, w, h * 0.34, 60, 18);
      for (const x of [0.1, 0.5, 0.9]) disc(c, w * x, h * 0.79, 16, '#c9a45a');
    },
  },
  {
    id: 'grinch',
    title: 'The Grinch Who Stole the Wi-Fi',
    tagline: 'His heart was two bars too small.',
    role: 'the person who knows the password',
    colors: ['#c8e08a', '#ffffff', '#c3142d', '#ffffff'],
    art: (c, w, h) => {
      poly(c, [[w * 0.08, h * 0.74], [w * 0.2, h * 0.36], [w * 0.36, h * 0.2], [w * 0.6, h * 0.16], [w * 0.5, h * 0.26], [w * 0.66, h * 0.5], [w * 0.95, h * 0.74]], '#6ea24b');
      poly(c, [[w * 0.36, h * 0.2], [w * 0.6, h * 0.16], [w * 0.5, h * 0.26], [w * 0.4, h * 0.27]], '#ffffff');
      hills(c, w, h * 0.7, h, '#ffffff');
      // the hand, reaching for the router
      c.strokeStyle = '#5f9b2f';
      c.lineCap = 'round';
      c.lineWidth = 62;
      c.beginPath();
      c.moveTo(w * 1.02, h * 0.17);
      c.quadraticCurveTo(w * 0.88, h * 0.12, w * 0.8, h * 0.19);
      c.stroke();
      c.lineWidth = 19;
      for (const a of [-0.5, 0, 0.5, 1]) {
        c.beginPath();
        c.moveTo(w * 0.8, h * 0.19);
        c.quadraticCurveTo(w * 0.72, h * (0.17 + a * 0.03), w * 0.7, h * (0.215 + a * 0.026));
        c.stroke();
      }
      rect(c, w * 0.92, h * 0.08, 130, 170, '#c3142d', 20);
      rect(c, w * 0.9, h * 0.075, 46, 190, '#ffffff', 22);
      c.strokeStyle = '#1d1d1d';
      c.lineWidth = 14;
      for (const r of [26, 56, 86]) {
        c.beginPath();
        c.arc(w * 0.62, h * 0.29, r, Math.PI * 1.22, Math.PI * 1.78);
        c.stroke();
      }
      disc(c, w * 0.62, h * 0.288, 11, '#1d1d1d');
      snow(c, w, h, 60);
    },
  },
  {
    id: 'potter',
    title: 'Harry Potter and the Chamber of Secret Santa',
    tagline: 'Ten points to whoever drew the boss.',
    role: 'the chosen one (by the office draw)',
    colors: ['#141034', '#2a1f5c', '#f0cf78', '#f0cf78'],
    art: (c, w, h) => {
      stars(c, w, h, 130);
      disc(c, w * 0.78, h * 0.17, 92, '#f6eac0');
      const castle = '#0b0820';
      for (const [x, y, ww] of [[0.02, 0.42, 0.1], [0.14, 0.34, 0.08], [0.24, 0.46, 0.12], [0.68, 0.44, 0.1], [0.8, 0.36, 0.08], [0.89, 0.47, 0.12]] as const) {
        rect(c, w * x, h * y, w * ww, h * 0.4, castle);
        poly(c, [[w * (x - 0.015), h * y], [w * (x + ww / 2), h * (y - 0.11)], [w * (x + ww + 0.015), h * y]], castle);
        for (const k of [0.04, 0.1, 0.16]) rect(c, w * (x + ww / 2) - 8, h * (y + k), 16, 30, '#ffc95c', 8);
      }
      hills(c, w, h * 0.7, h, '#1e1645');
      for (let i = 0; i < 9; i++) {
        const [x, y] = [w * (0.06 + i * 0.11), h * (0.08 + rnd(i + 9) * 0.13)];
        rect(c, x - 6, y, 12, 62, '#f3e6c4', 4);
        disc(c, x, y - 12, 10, '#ffc95c');
      }
    },
  },
  {
    id: 'die-hard',
    title: 'Die Hard Is a Christmas Movie',
    tagline: 'This ends the discussion.',
    role: 'the cousin who brings it up every year',
    colors: ['#2a0d0d', '#160606', '#ffb02e', '#ff6a2b'],
    art: (c, w, h) => {
      const g = c.createRadialGradient(w * 0.5, h * 0.34, 20, w * 0.5, h * 0.34, w * 0.7);
      g.addColorStop(0, '#ffcf5c');
      g.addColorStop(0.35, '#f06a1f');
      g.addColorStop(1, 'rgba(42,13,13,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      for (const [x, y, ww] of [[0.0, 0.4, 0.14], [0.12, 0.3, 0.12], [0.76, 0.28, 0.15], [0.9, 0.42, 0.12]] as const) {
        rect(c, w * x, h * y, w * ww, h * 0.6, '#120707');
        for (let i = 0; i < 40; i++) if (rnd(i + x * 90) > 0.45) rect(c, w * x + 12 + (i % 4) * ww * w * 0.23, h * y + 18 + Math.floor(i / 4) * 44, 16, 24, '#ffb02e');
      }
      poly(c, [[w * 0.76, h * 0.28], [w * 0.91, h * 0.28], [w * 0.835, h * 0.2]], '#120707');
      snow(c, w, h, 60, '#ffd98a');
    },
  },
  {
    id: 'frozen',
    title: 'Frozen: The Pizza',
    tagline: 'Let it thaw.',
    role: 'the one who never preheats',
    colors: ['#9fd8f4', '#eaf7ff', '#123a7a', '#ffffff'],
    art: (c, w, h) => {
      for (const [x, hh, ww, col] of [[0.0, 0.34, 0.2, '#7cc2ea'], [0.16, 0.5, 0.16, '#b9e6fb'], [0.68, 0.48, 0.16, '#b9e6fb'], [0.8, 0.36, 0.22, '#7cc2ea']] as const)
        poly(c, [[w * x, h * 0.72], [w * (x + ww * 0.3), h * (0.72 - hh)], [w * (x + ww * 0.62), h * (0.76 - hh)], [w * (x + ww), h * 0.72]], col);
      hills(c, w, h * 0.69, h, '#eaf7ff');
      c.save();
      c.translate(w * 0.83, h * 0.19);
      c.rotate(0.35);
      poly(c, [[-100, -84], [100, -84], [0, 130]], '#f2b43c');
      rect(c, -112, -108, 224, 40, '#c97a35', 20);
      for (const [x, y] of [[-40, -36], [36, -30], [0, 30]] as const) disc(c, x, y, 21, '#c8312b');
      c.restore();
      for (let i = 0; i < 6; i++) poly(c, [[w * 0.72 + i * 34, h * 0.23], [w * 0.72 + i * 34 + 24, h * 0.23], [w * 0.72 + i * 34 + 12, h * (0.28 + rnd(i) * 0.04)]], '#eaf7ff');
      snow(c, w, h, 100);
    },
  },
  {
    id: 'snoopy',
    title: 'Snoopy’s Open-Plan Doghouse',
    tagline: 'One bedroom. No walls. Great light.',
    role: 'the tenant on the roof',
    colors: ['#2e6fb7', '#ffffff', '#ffffff', '#ffe07a'],
    art: (c, w, h) => {
      stars(c, w, h, 50);
      hills(c, w, h * 0.66, h, '#ffffff');
      poly(c, [[w * 0.02, h * 0.5], [w * 0.2, h * 0.38], [w * 0.38, h * 0.5]], '#e4002b');
      rect(c, w * 0.06, h * 0.5, w * 0.28, h * 0.19, '#e4002b');
      c.fillStyle = '#16070a';
      c.beginPath();
      c.roundRect(w * 0.15, h * 0.55, w * 0.1, h * 0.14, [48, 48, 0, 0]);
      c.fill();
      bulbs(c, w * 0.02, h * 0.5, w * 0.38, h * 0.5, 34, 9, 9);
      // the saddest tree in the world
      c.strokeStyle = '#4a2f1b';
      c.lineWidth = 9;
      c.beginPath();
      c.moveTo(w * 0.8, h * 0.68);
      c.quadraticCurveTo(w * 0.79, h * 0.5, w * 0.87, h * 0.43);
      c.stroke();
      c.lineWidth = 5;
      for (const [x, y, dx] of [[0.797, 0.6, -60], [0.8, 0.57, 62], [0.81, 0.52, -48], [0.825, 0.49, 52]] as const) {
        c.beginPath();
        c.moveTo(w * x, h * y);
        c.lineTo(w * x + dx, h * y - 22);
        c.stroke();
        for (let i = 0; i < 4; i++) poly(c, [[w * x + dx * (0.35 + i * 0.2), h * y - 6 - i * 4], [w * x + dx * (0.3 + i * 0.2), h * y - 36 - i * 4], [w * x + dx * (0.45 + i * 0.2), h * y - 10 - i * 4]], '#2f7d3b');
      }
      disc(c, w * 0.872, h * 0.45, 24, '#e4002b');
      snow(c, w, h, 70);
    },
  },
  {
    id: 'elf',
    title: 'Elf: The Commute',
    tagline: 'The best way to spread cheer is in traffic, for all to hear.',
    role: 'a human raised by elves and public transport',
    colors: [BRAND.green, '#f2f7ee', '#ffffff', '#ffe14d'],
    art: (c, w, h) => {
      for (let i = 0; i < 9; i++) rect(c, w * (i * 0.115 - 0.01), h * (0.3 + rnd(i) * 0.14), w * 0.1, h * 0.5, i % 2 ? '#4f9a50' : '#43884a');
      rect(c, 0, h * 0.62, w, h * 0.4, '#3a3f46');
      rect(c, 0, h * 0.615, w, 18, '#f2f7ee');
      for (let i = 0; i < 5; i++) {
        const x = w * (0.02 + i * 0.205);
        rect(c, x, h * 0.565, w * 0.17, 66, '#ffd21f', 18);
        rect(c, x + 34, h * 0.538, w * 0.1, 52, '#ffd21f', 16);
        for (const k of [0.04, 0.13]) disc(c, x + w * k, h * 0.565 + 66, 17, '#141414');
      }
      for (const [x, s] of [[0.08, 1], [0.92, -1]] as const) {
        c.save();
        c.translate(w * x, h * 0.24);
        c.scale(s, 1);
        poly(c, [[-70, 60], [10, -130], [82, 60]], '#1f6b3a');
        rect(c, -84, 46, 182, 34, '#ffe14d', 17);
        poly(c, [[10, -130], [92, -96], [66, -60], [26, -92]], '#e8473f');
        c.restore();
      }
      snow(c, w, h, 90);
    },
  },
  {
    id: 'forks',
    title: 'May the Forks Be With You',
    tagline: 'A long time ago, at a table far, far away.',
    role: 'the last hope for seconds',
    colors: ['#06070f', '#10142a', '#ffe81f', '#7fd4ff'],
    art: (c, w, h) => {
      stars(c, w, h * 1.4, 190);
      disc(c, w * 0.8, h * 0.2, 130, '#8d95a6');
      disc(c, w * 0.765, h * 0.17, 34, '#6c7486');
      rect(c, w * 0.8 - 130, h * 0.2 - 4, 260, 8, '#4d5566');
      const saber = (x0: number, y0: number, x1: number, y1: number, color: string) => {
        c.lineCap = 'round';
        for (const [width, alpha, col] of [[54, 0.22, color], [32, 0.5, color], [13, 1, '#ffffff']] as const) {
          c.globalAlpha = alpha;
          c.strokeStyle = col;
          c.lineWidth = width;
          c.beginPath();
          c.moveTo(x0, y0);
          c.lineTo(x1, y1);
          // the blade is a fork, obviously
          const [dx, dy] = [(x1 - x0) * 0.2, (y1 - y0) * 0.2];
          for (const s of [-1, 1]) {
            c.moveTo(x1 - dx, y1 - dy);
            c.lineTo(x1 - dx - dy * 0.32 * s, y1 - dy + dx * 0.32 * s);
            c.lineTo(x1 - dy * 0.32 * s, y1 + dx * 0.32 * s);
          }
          c.stroke();
        }
        c.globalAlpha = 1;
      };
      saber(w * 0.1, h * 0.7, w * 0.17, h * 0.22, '#39a7ff');
      saber(w * 0.9, h * 0.7, w * 0.83, h * 0.33, '#ff3b4a');
      hills(c, w, h * 0.74, h, '#10142a');
    },
  },
  {
    id: 'titanic',
    title: 'Titanic: There Was Room',
    tagline: 'We measured the door.',
    role: 'the one who did the math',
    colors: ['#0f2d4a', '#0a1f35', '#f4d58a', '#f4d58a'],
    art: (c, w, h) => {
      stars(c, w, h, 110);
      poly(c, [[w * 0.0, h * 0.62], [w * 0.0, h * 0.36], [w * 0.32, h * 0.5], [w * 0.29, h * 0.62]], '#141a22');
      poly(c, [[w * 0.0, h * 0.36], [w * 0.32, h * 0.5], [w * 0.32, h * 0.515], [w * 0.0, h * 0.385]], '#ffffff');
      for (const x of [0.03, 0.12, 0.21]) {
        rect(c, w * x, h * (0.25 + x * 0.35), w * 0.05, h * 0.16, '#d9822b');
        rect(c, w * x, h * (0.25 + x * 0.35), w * 0.05, 24, '#141a22');
      }
      poly(c, [[w * 0.68, h * 0.62], [w * 0.76, h * 0.34], [w * 0.83, h * 0.4], [w * 0.9, h * 0.28], [w * 1.02, h * 0.62]], '#cfeaf7');
      poly(c, [[w * 0.9, h * 0.28], [w * 1.02, h * 0.62], [w * 0.88, h * 0.62]], '#93c6df');
      rect(c, 0, h * 0.61, w, h * 0.4, '#0a1f35');
      for (let i = 0; i < 20; i++) rect(c, rnd(i) * w, h * (0.64 + rnd(i + 5) * 0.3), 60 + rnd(i + 2) * 90, 5, 'rgba(160,210,235,0.35)', 3);
      rect(c, w * 0.2, h * 0.72, w * 0.6, 44, '#8a5a2f', 8);
      rect(c, w * 0.24, h * 0.727, w * 0.24, 16, '#6d4522', 5);
      rect(c, w * 0.52, h * 0.727, w * 0.24, 16, '#6d4522', 5);
    },
  },
  {
    id: 'espresso',
    title: 'The Polar Espresso',
    tagline: 'All aboard. Nobody sleeps.',
    role: 'passenger with a double shot',
    colors: ['#101b3d', '#dfe8f7', '#ffcf7a', '#ffcf7a'],
    art: (c, w, h) => {
      stars(c, w, h, 80);
      for (let i = 0; i < 9; i++) pineTree(c, w * (i * 0.125), h * 0.66, 250 + rnd(i) * 130, i % 2 ? '#1d3560' : '#16294e');
      hills(c, w, h * 0.65, h, '#dfe8f7', 1);
      // the engine is a moka pot
      rect(c, w * 0.02, h * 0.49, w * 0.26, 150, '#1a1a1f', 22);
      poly(c, [[w * 0.2, h * 0.49], [w * 0.22, h * 0.39], [w * 0.31, h * 0.39], [w * 0.33, h * 0.49]], '#c9ced8');
      poly(c, [[w * 0.2, h * 0.5], [w * 0.17, h * 0.6], [w * 0.36, h * 0.6], [w * 0.33, h * 0.5]], '#9aa2b1');
      disc(c, w * 0.265, h * 0.385, 16, '#1a1a1f');
      disc(c, w * 0.355, h * 0.53, 24, '#ffe08a');
      for (const x of [0.06, 0.14, 0.23, 0.32]) {
        disc(c, w * x, h * 0.61, 37, '#b3202c');
        disc(c, w * x, h * 0.61, 12, '#f0cf78');
      }
      steam(c, w * 0.28, h * 0.35, 62);
      snow(c, w, h, 130);
    },
  },
  {
    id: 'onion-rings',
    title: 'The Lord of the Onion Rings',
    tagline: 'One does not simply share an appetizer.',
    role: 'the bearer of the last ring',
    colors: ['#3a1708', '#1a0903', '#ffc04a', '#ff9a2e'],
    art: (c, w, h) => {
      poly(c, [[0, h * 0.72], [w * 0.16, h * 0.36], [w * 0.3, h * 0.58], [w * 0.5, h * 0.2], [w * 0.7, h * 0.56], [w * 0.86, h * 0.32], [w, h * 0.72]], '#240d04');
      poly(c, [[w * 0.44, h * 0.32], [w * 0.5, h * 0.2], [w * 0.56, h * 0.31]], '#ff7a1f');
      rect(c, 0, h * 0.7, w, h * 0.3, '#1a0903');
      for (const [x, y, r] of [[0.15, 0.2, 110], [0.86, 0.17, 92], [0.1, 0.6, 72], [0.91, 0.58, 84]] as const) {
        c.strokeStyle = '#8f4a12';
        c.lineWidth = r * 0.48;
        c.beginPath();
        c.arc(w * x, h * y, r * 0.72, 0, TAU);
        c.stroke();
        c.strokeStyle = '#f0a637';
        c.lineWidth = r * 0.36;
        c.beginPath();
        c.arc(w * x, h * y, r * 0.72, 0, TAU);
        c.stroke();
        for (let i = 0; i < 22; i++) disc(c, w * x + Math.cos(i * 2.4) * r * (0.62 + rnd(i) * 0.22), h * y + Math.sin(i * 2.4) * r * (0.62 + rnd(i) * 0.22), 5, '#ffd27a');
      }
      snow(c, w, h, 50, '#ffb04a');
    },
  },
  {
    id: 'phone-plan',
    title: 'E.T. Phone Plan',
    tagline: 'Unlimited calls home. Terms apply.',
    role: 'the friend with a basket',
    colors: ['#0c1a44', '#081029', '#bfe4ff', '#e8f3ff'],
    art: (c, w, h) => {
      stars(c, w, h, 130);
      disc(c, w * 0.5, h * 0.35, w * 0.44, '#dfe9f7');
      for (const [x, y, r] of [[0.24, 0.26, 44], [0.75, 0.24, 34], [0.78, 0.46, 56], [0.22, 0.45, 30]] as const) disc(c, w * x, h * y, r, '#c3d2e8');
      for (let i = 0; i < 10; i++) pineTree(c, w * (i * 0.115 - 0.02), h * 0.8, 260 + rnd(i + 3) * 150, '#060c20');
      rect(c, 0, h * 0.74, w, h * 0.3, '#060c20');
      // a bicycle across the moon
      c.save();
      c.translate(w * 0.8, h * 0.17);
      c.rotate(-0.16);
      c.strokeStyle = '#0a1230';
      c.lineWidth = 7;
      for (const x of [-48, 48]) {
        c.beginPath();
        c.arc(x, 26, 30, 0, TAU);
        c.stroke();
      }
      c.beginPath();
      c.moveTo(-48, 26);
      c.lineTo(-14, -18);
      c.lineTo(34, -18);
      c.lineTo(48, 26);
      c.moveTo(-14, -18);
      c.lineTo(0, 26);
      c.lineTo(34, -18);
      c.lineTo(44, -40);
      c.stroke();
      rect(c, 36, -48, 40, 30, '#0a1230', 5);
      disc(c, -4, -62, 15, '#0a1230');
      poly(c, [[-22, -16], [-14, -50], [10, -50], [34, -28], [20, -22], [4, -34], [-4, -12]], '#0a1230');
      c.restore();
    },
  },
  {
    id: 'love-actually',
    title: 'Love Actually, Send Help',
    tagline: 'To me, you are in my parking spot.',
    role: 'the person holding the cards at the door',
    colors: [BRAND.pink, '#fbe4ec', '#ffffff', '#ffffff'],
    art: (c, w, h) => {
      const heart = (x: number, y: number, s: number, color: string) => {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(x, y + s);
        c.bezierCurveTo(x - s * 1.6, y - s * 0.1, x - s * 0.9, y - s * 1.25, x, y - s * 0.45);
        c.bezierCurveTo(x + s * 0.9, y - s * 1.25, x + s * 1.6, y - s * 0.1, x, y + s);
        c.fill();
      };
      for (let i = 0; i < 26; i++) heart(rnd(i) * w, rnd(i + 40) * h * 0.7, 18 + rnd(i + 7) * 46, i % 3 ? '#d8718f' : '#a93a63');
      c.save();
      c.translate(w * 0.5, h * 0.18);
      c.strokeStyle = '#e4002b';
      c.lineWidth = 34;
      c.lineCap = 'butt';
      for (const s of [-1, 1]) {
        c.beginPath();
        c.ellipse(s * 92, -10, 94, 58, s * 0.3, 0, TAU);
        c.stroke();
      }
      c.restore();
      hills(c, w, h * 0.71, h, '#fbe4ec', 1);
    },
  },
  {
    id: 'nightmare',
    title: 'The Nightmare Before Coffee',
    tagline: 'What’s this? It’s 6 a.m. There are children everywhere.',
    role: 'the king of hitting snooze',
    colors: ['#f0a52b', '#17111f', '#ffffff', '#fff2b8'],
    art: (c, w, h) => {
      disc(c, w * 0.5, h * 0.32, w * 0.42, '#fff2b8');
      c.strokeStyle = '#17111f';
      c.lineCap = 'round';
      c.lineWidth = 64;
      c.beginPath();
      c.moveTo(w * -0.02, h * 0.76);
      c.bezierCurveTo(w * 0.2, h * 0.66, w * 0.24, h * 0.36, w * 0.08, h * 0.28);
      c.stroke();
      c.lineWidth = 40;
      c.beginPath();
      c.arc(w * 0.1, h * 0.34, 92, Math.PI * 1.42, Math.PI * 3.05);
      c.stroke();
      rect(c, 0, h * 0.72, w, h * 0.3, '#17111f');
      for (const [x, s] of [[0.78, 1], [0.9, 0.75], [0.66, 0.6]] as const) {
        disc(c, w * x, h * 0.72 - 46 * s, 62 * s, '#e06a1b');
        for (const k of [-1, 1]) poly(c, [[w * x + k * 26 * s - 14 * s, h * 0.72 - 50 * s], [w * x + k * 26 * s + 14 * s, h * 0.72 - 50 * s], [w * x + k * 26 * s, h * 0.72 - 78 * s]], '#17111f');
        rect(c, w * x - 32 * s, h * 0.72 - 34 * s, 64 * s, 12 * s, '#17111f', 5);
        poly(c, [[w * x - 44 * s, h * 0.72 - 100 * s], [w * x + 44 * s, h * 0.72 - 100 * s], [w * x + 26 * s, h * 0.72 - 178 * s]], '#c3142d');
      }
    },
  },
  {
    id: 'jurassic',
    title: 'Jurassic Parking',
    tagline: 'Mall. December 24. Life finds a spot.',
    role: 'circling since noon',
    colors: ['#b3202c', '#191919', '#ffe14d', '#ffe14d'],
    art: (c, w, h) => {
      disc(c, w * 0.5, h * 0.35, w * 0.46, '#191919');
      disc(c, w * 0.5, h * 0.35, w * 0.43, '#d9a93c');
      for (const [x, s] of [[0.02, 1], [0.98, -1]] as const) {
        c.save();
        c.translate(w * x, h * 0.74);
        c.scale(s, 1);
        poly(c, [[0, 0], [0, -250], [40, -390], [96, -470], [216, -474], [258, -440], [250, -412], [150, -404], [244, -378], [232, -352], [140, -340], [112, -220], [140, 0]], '#191919');
        disc(c, 132, -446, 10, '#ffe14d');
        for (let i = 0; i < 4; i++) poly(c, [[168 + i * 20, -406], [182 + i * 20, -406], [175 + i * 20, -386]], '#ffffff');
        poly(c, [[70, -474], [196, -478], [120, -566]], '#e4002b');
        disc(c, 116, -566, 20, '#ffffff');
        c.restore();
      }
      rect(c, 0, h * 0.73, w, h * 0.3, '#191919');
      for (let i = 0; i < 8; i++) poly(c, [[w * (i * 0.14), h * 0.74], [w * (i * 0.14) + 10, h * 0.74], [w * (i * 0.14) - 44, h * 0.84], [w * (i * 0.14) - 58, h * 0.84]], '#ffffff');
    },
  },
  {
    id: 'sir-lasagna',
    title: 'A Very Lasagna Christmas',
    tagline: 'He hates Mondays. This year, it falls on a Friday.',
    role: 'the human who opens the cans',
    colors: ['#f08a24', '#7a2410', '#ffffff', '#ffe3a3'],
    art: (c, w, h) => {
      for (let i = 0; i < 14; i++) {
        c.save();
        c.translate(w * 0.5, h * 0.36);
        c.rotate((i / 14) * TAU);
        poly(c, [[0, 0], [-95, -h], [95, -h]], i % 2 ? '#f7a03e' : '#e67a15');
        c.restore();
      }
      ['#f4c95d', '#c22a1c', '#f4c95d', '#c22a1c', '#ffd873'].forEach((col, i) => rect(c, -20, h * (0.73 - i * 0.035), w + 40, h * 0.04, col, 16));
      for (let i = 0; i < 9; i++) c.fillStyle = '#ffd873', c.beginPath(), c.ellipse(w * (0.05 + i * 0.12), h * 0.625, 34, 22 + rnd(i) * 46, 0, 0, TAU), c.fill();
      rect(c, 0, h * 0.76, w, h * 0.3, '#7a2410');
    },
  },
];

export const movieById = (id: unknown) => MOVIES.find((m) => m.id === id);

/** Which movie each gift belongs to. Anything not listed gets one that is always the same for it. */
const CAST: Record<string, string> = {
  'sir-lasagna': 'sir-lasagna',
  'dragon-egg': 'jurassic',
  'time-globe': 'espresso',
  'lone-sock': 'home-alone',
  'robot-butler': 'forks',
  'chosen-spoon': 'forks',
  'wizard-sweater': 'potter',
  'grump-apology': 'grinch',
  'questionable-wand': 'potter',
  'space-lantern': 'forks',
  'invisible-cloak': 'potter',
  'portal-mug': 'espresso',
  'confetti-umbrella': 'love-actually',
  'personal-cloud': 'frozen',
  'nap-license': 'nightmare',
  'proud-toaster': 'elf',
  'tiny-ufo': 'phone-plan',
  'retired-monster': 'nightmare',
  'santa-letter': 'grinch',
  'grow-mushroom': 'onion-rings',
  'dinner-dice': 'onion-rings',
  'singing-plant': 'elf',
  'dance-button': 'elf',
  'pet-rock': 'snoopy',
  'fridge-map': 'home-alone',
  'cardboard-crown': 'onion-rings',
  'courage-potion': 'die-hard',
  'tiny-violin': 'titanic',
  'gingerbread-studio': 'snoopy',
  'yeti-slippers': 'frozen',
  'old-mixtape': 'love-actually',
  'eternal-fruitcake': 'die-hard',
};

export function movieFor(gift: string): Movie {
  const own = gift.startsWith('movie-') ? gift.slice(6) : CAST[gift];
  return movieById(own) ?? MOVIES[[...gift].reduce((n, ch) => n + ch.charCodeAt(0), 0) % MOVIES.length]!;
}

/** Only the painted part, without any words. */
export function paintMovie(m: Movie, w: number, h: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d')!;
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, m.colors[0]);
  g.addColorStop(1, m.colors[1]);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // drawn on a 1080 wide sheet, whatever the size asked for
  const k = w / 1080;
  c.scale(k, k);
  m.art(c, 1080, h / k);
  return canvas;
}

export interface Cast {
  name?: string;
  photo?: HTMLCanvasElement | null;
  /** Where the photo sits in its frame: 1 fills it exactly, x and y go from -1 to 1. */
  zoom?: number;
  x?: number;
  y?: number;
  /** The gift that came out, as a supporting actor. */
  gift?: { name: string; picture: HTMLCanvasElement };
  /** Where the code in the corner leads. */
  link?: string;
}

const CX = 540;
const CY = 500;
const R = 352;

/** How many pixels of the poster the photo can travel in each direction before its edge shows. */
export function photoRoom(photo: HTMLCanvasElement, zoom: number): [number, number] {
  const k = Math.max((R * 2) / photo.width, (R * 2) / photo.height) * zoom;
  return [(photo.width * k - R * 2) / 2, (photo.height * k - R * 2) / 2];
}

/** The whole poster, 1080 x 1350. Without a photo there is a hole that says so. */
export function drawMovie(m: Movie, cast: Cast): HTMLCanvasElement {
  const canvas = paintMovie(m, 1080, 1350);
  const c = canvas.getContext('2d')!;
  c.setTransform(1, 0, 0, 1, 0, 0);
  const [, , ink, glow] = m.colors;

  // light behind the star
  const g = c.createRadialGradient(CX, CY, R * 0.5, CX, CY, R * 1.7);
  g.addColorStop(0, glow);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.globalAlpha = 0.55;
  c.fillStyle = g;
  c.fillRect(0, 0, 1080, 1350);
  c.globalAlpha = 1;

  const outline = (r: number) => {
    c.beginPath();
    wavyStar(r, 200).forEach(([x, y], i) => (i ? c.lineTo(CX + x, CY + y) : c.moveTo(CX + x, CY + y)));
    c.closePath();
  };
  outline(R + 20);
  c.fillStyle = '#ffffff';
  c.fill();
  c.save();
  outline(R);
  c.clip();
  if (cast.photo) {
    const p = cast.photo;
    const k = Math.max((R * 2) / p.width, (R * 2) / p.height) * (cast.zoom ?? 1);
    const [w, h] = [p.width * k, p.height * k];
    c.drawImage(p, CX - w / 2 + ((cast.x ?? 0) * (w - R * 2)) / 2, CY - h / 2 + ((cast.y ?? 0) * (h - R * 2)) / 2, w, h);
  } else {
    c.fillStyle = '#111111';
    c.fillRect(CX - R, CY - R, R * 2, R * 2);
    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `800 92px ${SANS}`;
    ['YOUR', 'FACE', 'HERE'].forEach((t, i) => c.fillText(t, CX, CY - 96 + i * 98));
  }
  c.restore();

  if (cast.gift) {
    c.save();
    c.shadowColor = 'rgba(0,0,0,0.45)';
    c.shadowBlur = 34;
    c.shadowOffsetY = 14;
    c.drawImage(cast.gift.picture, 690, 560, 340, 340);
    c.restore();
  }

  // everything written sits on a fade to black, like every poster in every cinema
  const fade = c.createLinearGradient(0, 760, 0, 1350);
  fade.addColorStop(0, 'rgba(8,6,12,0)');
  fade.addColorStop(0.3, 'rgba(8,6,12,0.72)');
  fade.addColorStop(1, 'rgba(8,6,12,0.97)');
  c.fillStyle = fade;
  c.fillRect(0, 760, 1080, 590);
  const top = c.createLinearGradient(0, 0, 0, 210);
  top.addColorStop(0, 'rgba(8,6,12,0.78)');
  top.addColorStop(1, 'rgba(8,6,12,0)');
  c.fillStyle = top;
  c.fillRect(0, 0, 1080, 210);

  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillStyle = '#ffffff';
  const name = (cast.name?.trim() || 'You').toUpperCase();
  let size = 76;
  do c.font = `800 ${size}px ${SANS}`;
  while (c.measureText(name).width > 960 && (size -= 2) > 30);
  c.fillText(name, CX, 108);

  // the title: as big as it fits in three lines, and never under the code in the corner
  const words = m.title.toUpperCase().split(' ');
  let rows: string[] = [];
  size = 112;
  for (; size > 50; size -= 4) {
    c.font = `800 ${size}px ${SANS}`;
    rows = [];
    let row = '';
    for (const w of words) {
      const next = row ? `${row} ${w}` : w;
      if (row && c.measureText(next).width > 972) {
        rows.push(row);
        row = w;
      } else row = next;
    }
    rows.push(row);
    if (rows.length * size <= 236 && rows.every((r) => c.measureText(r).width <= 972)) break;
  }
  const bottom = 1106;
  c.fillStyle = ink === '#ffffff' || ink.startsWith('#f') ? ink : '#ffffff';
  rows.forEach((r, i) => c.fillText(r, CX, bottom - (rows.length - 1 - i) * size * 0.98));
  c.fillStyle = '#ffffff';
  size = 34;
  do c.font = `500 ${size}px ${SANS}`;
  while (c.measureText(m.tagline).width > 972 && --size > 18);
  c.fillText(m.tagline, CX, bottom + 52);

  // the block of tiny credits
  const credits = [
    `${HOUSE} presents a ${EVENT} production`,
    `starring ${cast.name?.trim() || 'you'} as ${m.role}`,
    cast.gift ? `with ${cast.gift.name} as the gift nobody asked for` : 'with a gift nobody asked for',
  ];
  c.textAlign = 'left';
  c.fillStyle = 'rgba(255,255,255,0.86)';
  const room = cast.link ? 800 : 972;
  credits.forEach((line, i) => {
    const text = line.toUpperCase();
    let s = 27;
    c.font = `500 ${s}px ${SANS}`;
    const squeeze = 0.74;
    while (c.measureText(text).width * squeeze > room && s > 15) c.font = `500 ${--s}px ${SANS}`;
    c.save();
    c.translate(54, 1212 + i * 32);
    c.scale(squeeze, 1);
    c.fillText(text, 0, 0);
    c.restore();
  });
  drawLogo(c, 54, 1296, 260, '#ffffff');
  if (cast.link) {
    drawQr(c, cast.link, 890, 1180, 136);
    c.textAlign = 'right';
    c.font = `600 22px ${SANS}`;
    c.fillText('Scan to star in yours', 870, 1318);
  }
  return canvas;
}
