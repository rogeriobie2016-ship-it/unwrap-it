// How each gift is sculpted. Units are loose (about 1 tall): the stage scales every model to the same size.
// x is right, y is up, z comes toward you.
import * as THREE from 'three';
import { BRAND } from '../brand';
import { drawMovie, movieById } from '../movies';
import { Kit, type V3 } from '../scene/kit';

export interface Model {
  root: THREE.Group;
  tick?: (t: number) => void;
}
export interface ModelContext {
  /** First letter of whoever gets the gift, for the sweater. */
  initial: string;
  /** A finished poster to hang in the frame, instead of the one with the hole in it. */
  poster?: HTMLCanvasElement | null;
}
type Sculptor = (k: Kit, ctx: ModelContext) => ((t: number) => void) | void;

const PI = Math.PI;
const DISPLAY = '"Bagel Fat One", system-ui, sans-serif';

/** Centered text that shrinks until it fits. */
function text(c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, maxW: number, color: string) {
  c.fillStyle = color;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  do c.font = `${size}px ${DISPLAY}`;
  while (c.measureText(s).width > maxW && (size -= 2) > 8);
  c.fillText(s, x, y);
}

function star(points = 5, outer = 1, inner = 0.45): [number, number][] {
  return Array.from({ length: points * 2 }, (_, i) => {
    const a = (i / (points * 2)) * PI * 2 + PI / 2;
    const r = i % 2 ? inner : outer;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
}

function heart(size: number) {
  const s = new THREE.Shape();
  s.moveTo(0, -size);
  s.bezierCurveTo(-size * 1.6, size * 0.1, -size * 0.9, size * 1.25, 0, size * 0.45);
  s.bezierCurveTo(size * 0.9, size * 1.25, size * 1.6, size * 0.1, 0, -size);
  return s;
}

function santaHat(k: Kit, [x, y, z]: V3, r: number) {
  k.ring(r, r * 0.24, '#ffffff', [x, y, z], { r: [PI / 2, 0, 0] });
  k.cone(r * 0.98, r * 1.9, '#e0263b', [x + r * 0.2, y + r * 0.9, z], { r: [0, 0, -0.22] });
  k.ball(r * 0.3, '#ffffff', [x + r * 0.45, y + r * 1.9, z]);
}

const SCULPTORS: Record<string, Sculptor> = {
  'sir-lasagna': (k) => {
    const fur = '#ff8a1f';
    // the dress
    k.lathe([[0.02, 0.62], [0.16, 0.6], [0.2, 0.46], [0.3, 0.26], [0.46, 0.06], [0.44, 0.02], [0, 0.02]], '#d81f38');
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * PI * 2;
      k.ball(0.065, '#ffffff', [Math.cos(a) * 0.45, 0.05, Math.sin(a) * 0.45]);
    }
    for (const y of [0.5, 0.4]) k.ball(0.025, '#ffc02e', [0, y, 0.2 + (0.5 - y) * 0.55], { f: 'metal' });
    for (const s of [-1, 1]) k.ball(0.09, fur, [s * 0.15, 0, 0.3], { s: [1, 0.7, 1.4] });
    // the head
    k.ball(0.3, fur, [0, 0.84, 0], { s: [1.12, 0.95, 0.95] });
    for (const s of [-1, 1]) {
      k.cone(0.11, 0.2, fur, [s * 0.21, 1.12, 0], { r: [0, 0, -s * 0.35] });
      k.cone(0.065, 0.13, '#ffb3c7', [s * 0.205, 1.1, 0.05], { r: [0.1, 0, -s * 0.35] });
      k.ball(0.095, '#fff3e2', [s * 0.075, 0.76, 0.255], { s: [1, 0.8, 0.7] });
      for (const a of [-0.18, 0.05]) {
        k.cyl(0.006, 0.006, 0.24, '#ffffff', [s * 0.27, 0.77 + a * 0.2, 0.26], { r: [0, 0, PI / 2 + s * a] });
      }
      k.ball(0.05, '#ffb3c7', [s * 0.23, 0.79, 0.215], { s: [1, 0.7, 0.4] });
    }
    k.ball(0.035, '#ff5c86', [0, 0.82, 0.32], { f: 'gloss', s: [1.2, 0.8, 0.8] });
    k.eyes([0, 0.92, 0.265], 0.048, 0.2);
    // a monocle, obviously
    k.ring(0.075, 0.012, '#ffc02e', [0.1, 0.92, 0.3], { f: 'metal' });
    k.hose([[0.17, 0.9, 0.3], [0.24, 0.78, 0.28], [0.2, 0.62, 0.2]], 0.005, '#ffc02e', { f: 'metal' });
    santaHat(k, [0, 1.09, 0], 0.13);
    // arms and the lasagna
    for (const s of [-1, 1]) {
      k.hose([[s * 0.18, 0.52, 0.05], [s * 0.3, 0.42, 0.2], [s * 0.21, 0.37, 0.4]], 0.05, '#d81f38');
      k.ball(0.065, fur, [s * 0.2, 0.36, 0.42]);
    }
    const pan: V3 = [0, 0.37, 0.47];
    const layers: [number, string][] = [[0, '#f4c95d'], [0.03, '#c22a1c'], [0.06, '#f4c95d'], [0.09, '#c22a1c'], [0.12, '#ffd873']];
    for (const [dy, color] of layers) k.soft(0.36, 0.032, 0.24, 0.012, color, [pan[0], pan[1] + dy, pan[2]], { f: 'gloss' });
    for (const [x, z] of [[-0.1, 0.04], [0.06, -0.05], [0.11, 0.07], [-0.03, -0.02]] as const) {
      k.ball(0.035, '#fff0b8', [x, pan[1] + 0.137, pan[2] + z], { s: [1.3, 0.3, 1] });
    }
    k.box(0.4, 0.02, 0.28, '#8fa3b0', [0, pan[1] - 0.027, pan[2]], { f: 'metal' });
    const steam = [0, 1, 2].map((i) => {
      const puff = k.part([(i - 1) * 0.1, 0.55, 0.47]);
      puff.ball(0.028, '#ffffff', [0, 0, 0], { f: 'glass' });
      puff.ball(0.02, '#ffffff', [0.02, 0.035, 0], { f: 'glass' });
      return puff.group;
    });
    const tail = k.part([0, 0.2, -0.3]);
    tail.hose([[0, 0, 0], [0.16, 0.05, -0.16], [0.3, 0.22, -0.18], [0.26, 0.42, -0.14]], 0.045, fur);
    tail.ball(0.062, '#fff3e2', [0.26, 0.43, -0.14]);
    return (t) => {
      tail.group.rotation.y = Math.sin(t * 2.4) * 0.5;
      steam.forEach((p, i) => {
        const u = (t * 0.5 + i / 3) % 1;
        p.position.y = 0.55 + u * 0.22;
        p.scale.setScalar(Math.sin(u * PI) * 1.3 + 0.01);
      });
    };
  },

  'dragon-egg': (k) => {
    const shell = '#1f8f6a';
    const half = (top: boolean) => {
      const pts: [number, number][] = [];
      for (let i = 0; i <= 14; i++) {
        const u = top ? i / 14 : 1 - i / 14;
        const a = u * (PI / 2);
        pts.push([Math.cos(a) * 0.36 + 0.001, Math.sin(a) * (top ? 0.52 : -0.36)]);
      }
      return pts;
    };
    const crown = (kit: Kit, y: number, dir: number) => {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * PI * 2;
        kit.cone(0.1, 0.14, shell, [Math.cos(a) * 0.335, y + dir * 0.05, Math.sin(a) * 0.335], {
          f: 'gloss',
          s: [1, dir, 0.25],
          r: [0, -a + PI / 2, 0],
        });
      }
    };
    const scales = (kit: Kit, rows: [number, number][]) => {
      for (const [y, r] of rows)
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * PI * 2 + y * 9;
          kit.ball(0.07, '#43c590', [Math.cos(a) * r, y, Math.sin(a) * r], { s: [1, 1.15, 1], f: 'gloss' });
        }
    };
    k.lathe(half(false), shell, [0, 0.4, 0], { f: 'gloss' });
    crown(k, 0.42, 1);
    scales(k, [[0.14, 0.215], [0.28, 0.295]]);
    k.ball(0.335, '#fff1b8', [0, 0.38, 0], { s: [1, 0.35, 1] });
    const duck = k.part([0, 0.42, 0]);
    duck.ball(0.22, '#ffd21f', [0, 0.02, 0]);
    duck.ball(0.19, '#ffd21f', [0, 0.27, 0.03]);
    duck.cone(0.07, 0.12, '#ff8a1f', [0, 0.25, 0.24], { r: [PI / 2, 0, 0], s: [1.3, 1, 0.6], f: 'gloss' });
    duck.eyes([0, 0.32, 0.18], 0.034, 0.14);
    for (const s of [-1, 1]) duck.ball(0.1, '#ffc400', [s * 0.2, 0.06, 0], { s: [0.4, 0.7, 1], r: [0, 0, s * 0.4] });
    duck.cone(0.03, 0.1, '#ffd21f', [0, 0.48, 0], { r: [0, 0, 0.4] });
    for (const s of [-1, 1]) duck.cone(0.04, 0.1, '#e0263b', [s * 0.11, 0.45, 0], { r: [0, 0, -s * 0.4], f: 'gloss' });
    const lid = k.part([0, 0.8, 0]);
    lid.lathe(half(true), shell, [0, -0.02, 0], { f: 'gloss' });
    crown(lid, 0.01, -1);
    scales(lid, [[0.12, 0.31], [0.28, 0.235], [0.4, 0.15]]);
    return (t) => {
      const peek = Math.max(0, Math.sin(t * 1.6));
      duck.group.position.y = 0.42 + peek * 0.06;
      duck.group.rotation.y = Math.sin(t * 1.1) * 0.5;
      lid.group.position.y = 0.86 + peek * 0.1;
      lid.group.rotation.z = Math.sin(t * 2.2) * 0.12 + 0.12;
    };
  },

  'time-globe': (k) => {
    k.cyl(0.36, 0.42, 0.16, '#7a3418', [0, 0.08, 0], { f: 'gloss' });
    k.ring(0.37, 0.025, '#ffc02e', [0, 0.17, 0], { r: [PI / 2, 0, 0], f: 'metal' });
    k.print(0.3, 0.1, (c, w, h) => {
      c.fillStyle = '#ffc02e';
      c.roundRect(0, 0, w, h, h * 0.3);
      c.fill();
      text(c, 'DEC 2009', w / 2, h * 0.54, h * 0.7, w * 0.9, '#3b0d26');
    }, [0, 0.08, 0.405]);
    k.ball(0.4, '#cfeaff', [0, 0.54, 0], { f: 'glass' });
    k.ball(0.36, '#ffffff', [0, 0.25, 0], { s: [0.92, 0.3, 0.92] });
    // the house
    k.box(0.24, 0.17, 0.2, '#ff8fab', [0, 0.42, 0]);
    k.cyl(0.001, 0.21, 0.14, '#8c1d3a', [0, 0.57, 0], { r: [0, PI / 4, 0] });
    k.box(0.05, 0.13, 0.05, '#8c1d3a', [0.08, 0.6, 0]);
    k.box(0.055, 0.1, 0.01, '#5b2a14', [0, 0.385, 0.102]);
    for (const s of [-1, 1]) k.box(0.045, 0.05, 0.01, '#ffe27a', [s * 0.075, 0.44, 0.102], { f: 'glow' });
    k.cone(0.07, 0.2, '#167a4c', [-0.22, 0.43, 0.06]);
    k.cone(0.05, 0.14, '#1d9460', [0.22, 0.4, 0.08]);
    const snow = Array.from({ length: 5 }, (_, i) => {
      const p = k.part([0, 0.54, 0]);
      for (let j = 0; j < 7; j++) {
        const a = j * 2.4 + i;
        const r = 0.12 + ((j * 37 + i * 13) % 20) / 100;
        p.ball(0.012, '#ffffff', [Math.cos(a) * r, (((j * 53 + i * 29) % 40) - 20) / 100, Math.sin(a) * r], { f: 'glow' });
      }
      return p.group;
    });
    return (t) =>
      snow.forEach((s, i) => {
        s.rotation.y = -t * (0.5 + i * 0.15); // the snow spins backwards: it is a time machine
        s.position.y = 0.56 + Math.sin(t * 0.9 + i) * 0.05;
      });
  },

  'lone-sock': (k) => {
    const c = '#6b3fd4';
    k.hose([[0, 0.95, 0], [0, 0.65, 0], [0, 0.36, 0.02], [0.1, 0.2, 0.04], [0.32, 0.16, 0.06]], 0.16, c);
    k.ball(0.163, '#ffc02e', [0.34, 0.16, 0.06]);
    k.ball(0.17, '#ffc02e', [-0.02, 0.24, 0.02], { s: [0.95, 0.9, 0.95] });
    k.cyl(0.19, 0.185, 0.17, '#ffc02e', [0, 0.95, 0]);
    k.cyl(0.165, 0.165, 0.01, '#2a1458', [0, 1.037, 0]);
    for (const y of [0.78, 0.5]) k.ring(0.158, 0.02, '#ff5c86', [0, y, 0], { r: [PI / 2, 0, 0] });
    k.eyes([0, 0.67, 0.165], 0.042, 0.14);
    k.frown([0, 0.55, 0.165], 0.04, 0.011);
    k.ball(0.02, '#7fd4ff', [0.1, 0.6, 0.165], { f: 'gloss', s: [0.8, 1.4, 0.8] });
    // laurels and a halo: it is legendary, after all
    k.ring(0.27, 0.018, '#ffe27a', [0, 1.2, 0], { r: [PI / 2 + 0.2, 0, 0], f: 'glow' });
    const stars = k.part([0, 0.6, 0]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2;
      stars.slab(star().map(([x, y]) => [x * 0.05, y * 0.05]), 0.02, '#ffd84d', [Math.cos(a) * 0.45, Math.sin(i * 2) * 0.2, Math.sin(a) * 0.45], { f: 'glow' });
    }
    return (t) => void (stars.group.rotation.y = t * 0.9);
  },

  'robot-butler': (k) => {
    const tin = '#9fb4c4';
    k.soft(0.44, 0.42, 0.3, 0.06, tin, [0, 0.42, 0], { f: 'metal' });
    k.slab([[-0.13, 0.17], [0.13, 0.17], [0, -0.14]], 0.02, '#ffffff', [0, 0.46, 0.155]);
    for (const s of [-1, 1]) {
      k.cone(0.05, 0.09, '#1d0a16', [s * 0.05, 0.6, 0.185], { r: [0, 0, s * (PI / 2)], f: 'gloss', s: [1, 1, 0.6] });
      k.slab([[0, 0], [s * 0.13, 0], [s * 0.15, -0.3], [s * 0.06, -0.34]], 0.02, '#26202e', [s * 0.07, 0.62, 0.155]);
      k.cyl(0.05, 0.05, 0.16, '#5a6b78', [s * 0.11, 0.16, 0], { f: 'metal' });
      k.ball(0.09, '#26202e', [s * 0.11, 0.05, 0.04], { s: [1, 0.6, 1.4], f: 'gloss' });
    }
    k.ball(0.022, '#1d0a16', [0, 0.6, 0.195], { f: 'gloss' });
    const head = k.part([0, 0.68, 0]);
    head.cyl(0.05, 0.06, 0.08, '#5a6b78', [0, 0, 0], { f: 'metal' });
    head.soft(0.36, 0.28, 0.28, 0.07, tin, [0, 0.18, 0], { f: 'metal' });
    head.soft(0.29, 0.15, 0.03, 0.014, '#16202a', [0, 0.2, 0.135], { f: 'gloss' });
    for (const s of [-1, 1]) {
      head.ball(0.034, '#7dffce', [s * 0.075, 0.21, 0.152], { f: 'glow', s: [1, 1, 0.4] });
      head.hose([[0, 0.1, 0.16], [s * 0.06, 0.115, 0.16], [s * 0.13, 0.085, 0.155], [s * 0.16, 0.13, 0.15]], 0.018, '#e8e8f0');
      head.cyl(0.05, 0.05, 0.04, '#e0263b', [s * 0.2, 0.18, 0], { r: [0, 0, PI / 2], f: 'gloss' });
    }
    head.cyl(0.012, 0.012, 0.12, '#5a6b78', [0, 0.37, 0], { f: 'metal' });
    head.ball(0.035, '#e0263b', [0, 0.45, 0], { f: 'glow' });
    k.hose([[-0.22, 0.54, 0], [-0.34, 0.42, 0.04], [-0.3, 0.28, 0.1]], 0.035, '#5a6b78', { f: 'metal' });
    k.ball(0.055, '#ffffff', [-0.3, 0.27, 0.1]);
    const arm = k.part([0.22, 0.54, 0]);
    arm.hose([[0, 0, 0], [0.13, -0.08, 0.08], [0.16, 0.0, 0.22]], 0.035, '#5a6b78', { f: 'metal' });
    arm.ball(0.055, '#ffffff', [0.16, 0.02, 0.24]);
    arm.cyl(0.17, 0.15, 0.02, '#f0f4f8', [0.16, 0.08, 0.26], { f: 'metal' });
    arm.cyl(0.075, 0.075, 0.03, '#c98443', [0.16, 0.105, 0.26]);
    for (let i = 0; i < 5; i++) arm.ball(0.014, '#43200c', [0.16 + Math.cos(i * 2.4) * 0.04, 0.122, 0.26 + Math.sin(i * 2.4) * 0.04]);
    return (t) => {
      head.group.rotation.y = Math.sin(t * 1.3) * 0.3;
      arm.group.rotation.z = Math.sin(t * 2.1) * 0.06;
    };
  },

  'chosen-spoon': (k) => {
    k.add(new THREE.DodecahedronGeometry(0.36, 1), '#7d7a8c', [0, 0.16, 0], { s: [1.15, 0.62, 0.95] });
    k.add(new THREE.DodecahedronGeometry(0.17, 1), '#95929f', [0.3, 0.06, 0.14], { s: [1.2, 0.7, 1] });
    k.add(new THREE.DodecahedronGeometry(0.13, 1), '#69667a', [-0.32, 0.05, 0.16]);
    for (const [x, y, z] of [[-0.18, 0.31, 0.16], [0.24, 0.2, 0.22], [-0.3, 0.13, 0.22]] as V3[]) k.ball(0.07, '#3fa34d', [x, y, z], { s: [1.5, 0.5, 1] });
    const spoon = k.part([0, 0.36, 0]);
    spoon.cyl(0.032, 0.026, 0.56, '#ffc94d', [0, 0.26, 0], { f: 'metal' });
    spoon.ball(0.15, '#ffc94d', [0, 0.66, 0], { s: [0.86, 1.2, 0.32], f: 'metal' });
    spoon.ball(0.125, '#ffe9a8', [0, 0.67, 0.03], { s: [0.8, 1.15, 0.22], f: 'gloss' });
    spoon.ball(0.03, '#e0263b', [0, 0.44, 0.035], { f: 'gloss' });
    for (const y of [0.1, 0.18]) spoon.ring(0.034, 0.01, '#ffffff', [0, y, 0], { r: [PI / 2, 0, 0], f: 'metal' });
    const rays = k.part([0, 1.02, -0.12]);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2;
      rays.slab([[-0.014, 0.24], [0.014, 0.24], [0.034, 0.44], [-0.034, 0.44]], 0.005, '#fff0a8', [0, 0, 0], { r: [0, 0, a], f: 'glow' });
    }
    return (t) => {
      rays.group.rotation.z = t * 0.35;
      spoon.group.position.y = 0.36 + Math.sin(t * 1.8) * 0.012;
    };
  },

  'wizard-sweater': (k, { initial }) => {
    const wool = '#8c1d3a';
    const dark = '#6f1430';
    const gold = '#ffc02e';
    k.soft(0.66, 0.7, 0.24, 0.1, wool, [0, 0.45, 0]);
    for (const s of [-1, 1]) {
      k.hose([[s * 0.24, 0.72, 0], [s * 0.45, 0.58, 0.02], [s * 0.52, 0.3, 0.05]], 0.105, wool);
      k.cyl(0.105, 0.1, 0.09, gold, [s * 0.525, 0.25, 0.055], { r: [0.1, 0, s * 0.1] });
    }
    k.soft(0.68, 0.1, 0.26, 0.04, gold, [0, 0.12, 0]);
    k.ring(0.14, 0.045, gold, [0, 0.79, 0], { r: [PI / 2, 0, 0], s: [1, 0.8, 1] });
    k.cyl(0.13, 0.13, 0.02, '#3b0d26', [0, 0.785, 0], { s: [1, 1, 0.8] });
    for (let i = -5; i <= 5; i++) k.cyl(0.011, 0.011, 0.56, dark, [i * 0.056, 0.46, 0.119]);
    k.print(0.42, 0.42, (c, w, h) => text(c, initial || '?', w / 2, h * 0.53, h * 1.05, w, gold), [0, 0.46, 0.138]);
    // two needles still in it: grandma is not done
    for (const s of [-1, 1]) {
      k.cyl(0.014, 0.014, 0.6, '#f0d9b5', [s * 0.14, 0.95, 0.02], { r: [0, 0, s * 0.6] });
      k.ball(0.04, '#5b3fd4', [s * 0.14 - s * 0.17, 1.2, 0.02], { f: 'gloss' });
    }
    const yarn = k.part([0.46, 0.06, 0.3]);
    yarn.ball(0.13, gold);
    for (let i = 0; i < 5; i++) yarn.ring(0.128, 0.013, '#ffdb7a', [0, 0, 0], { r: [i * 0.7, i * 1.1, 0] });
    return (t) => void (yarn.group.rotation.x = Math.sin(t * 1.5) * 0.6);
  },

  'grump-apology': (k) => {
    const paper = '#e0567a';
    k.soft(0.56, 0.42, 0.5, 0.03, paper, [0, 0.23, 0], { r: [0, 0.1, 0.07] });
    k.soft(0.6, 0.12, 0.54, 0.03, '#b3325a', [0.05, 0.47, 0], { r: [0.1, 0.1, -0.16] });
    for (const [x, y, rz] of [[-0.12, 0.28, 0.5], [0.12, 0.2, -0.6], [0.02, 0.36, 0.1]] as const) {
      k.box(0.3, 0.055, 0.02, '#e9e2c6', [x, y, 0.262], { r: [0, 0.1, rz] });
    }
    k.print(0.36, 0.26, (c, w, h) => {
      c.fillStyle = '#fff7d6';
      c.fillRect(0, 0, w, h);
      text(c, 'SORRY', w / 2, h * 0.26, h * 0.26, w * 0.9, '#1c6b3a');
      text(c, 'I broke it.', w / 2, h * 0.53, h * 0.16, w * 0.9, '#3b0d26');
      text(c, 'Good for 1 repair', w / 2, h * 0.78, h * 0.16, w * 0.9, '#3b0d26');
    }, [0.1, 0.12, 0.31], { r: [-0.08, 0.1, -0.08] });
    // The Grump, peeking from behind
    const g = k.part([-0.1, 0.56, -0.16]);
    g.ball(0.24, '#5fa83a', [0, 0.1, 0], { s: [1, 1.05, 0.9] });
    for (let i = -2; i <= 2; i++) g.cone(0.045, 0.2, '#4c8f2c', [i * 0.055, 0.36 - Math.abs(i) * 0.03, 0], { r: [0, 0, -i * 0.28] });
    for (const s of [-1, 1]) {
      g.ball(0.062, '#fff6c9', [s * 0.085, 0.15, 0.185], { f: 'gloss' });
      g.ball(0.026, '#1d0a16', [s * 0.078, 0.14, 0.24], { f: 'gloss' });
      g.box(0.13, 0.032, 0.04, '#2f5e1a', [s * 0.09, 0.225, 0.2], { r: [0, 0, s * 0.35] });
      g.ball(0.07, '#5fa83a', [s * 0.25, 0.1, 0], { s: [0.6, 1, 0.5] });
      g.ball(0.07, '#5fa83a', [s * 0.17 + 0.07, -0.05, 0.26]);
    }
    g.ball(0.05, '#83c95a', [0, 0.08, 0.23], { f: 'gloss' });
    g.frown([0, -0.02, 0.225], 0.06, 0.013);
    return (t) => {
      g.group.position.y = 0.56 + Math.sin(t * 1.4) * 0.03;
      g.group.rotation.z = Math.sin(t * 0.9) * 0.07;
    };
  },

  'questionable-wand': (k) => {
    const w = k.part([0, 0.5, 0]);
    w.group.rotation.z = -0.6;
    w.cyl(0.022, 0.045, 0.86, '#7a4320', [0, 0, 0], { f: 'gloss' });
    for (let i = 0; i < 4; i++) w.ring(0.05 - i * 0.003, 0.014, '#54290f', [0, -0.36 + i * 0.07, 0], { r: [PI / 2 + 0.3, 0, 0] });
    w.ball(0.06, '#ffc02e', [0, -0.45, 0], { f: 'metal' });
    w.ring(0.036, 0.013, '#ffc02e', [0, -0.08, 0], { r: [PI / 2, 0, 0], f: 'metal' });
    const tip = w.part([0, 0.47, 0]);
    tip.slab(star(5, 0.15, 0.07), 0.04, '#ffe27a', [0, 0, 0], { f: 'glow' });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const r = 0.18 + (i % 3) * 0.06;
      tip.slab(star(4, 0.035, 0.012), 0.008, ['#ff8fd0', '#8fe3ff', '#fff6c9'][i % 3]!, [Math.cos(a) * r, Math.sin(a) * r, ((i % 4) - 1.5) * 0.06], { f: 'glow' });
    }
    // the shinier socks
    const sock = (x: number, color: string) => {
      k.hose([[x, 0.42, 0.14], [x, 0.22, 0.14], [x + 0.03, 0.1, 0.15], [x + 0.16, 0.08, 0.17]], 0.06, color, { f: 'metal' });
      k.ball(0.06, color, [x + 0.16, 0.08, 0.17], { f: 'metal' });
      k.cyl(0.07, 0.07, 0.06, '#ffffff', [x, 0.42, 0.14]);
    };
    sock(0.1, '#ff5ca8');
    sock(0.3, '#ff5ca8');
    return (t) => {
      tip.group.rotation.z = t * 1.5;
      tip.group.scale.setScalar(1 + Math.sin(t * 7) * 0.1);
      w.group.rotation.z = -0.6 + Math.sin(t * 2) * 0.1;
    };
  },

  'space-lantern': (k) => {
    const s = k.part([0, 0.5, 0]);
    s.group.rotation.z = -0.45;
    s.cyl(0.07, 0.07, 0.34, '#aeb8c2', [0, -0.36, 0], { f: 'metal' });
    for (let i = 0; i < 4; i++) s.ring(0.07, 0.015, '#26202e', [0, -0.49 + i * 0.055, 0], { r: [PI / 2, 0, 0] });
    s.cyl(0.095, 0.075, 0.07, '#ffc02e', [0, -0.17, 0], { f: 'metal' });
    s.box(0.04, 0.07, 0.04, '#e0263b', [0, -0.27, 0.07], { f: 'gloss' });
    s.ring(0.045, 0.012, '#aeb8c2', [0, -0.56, 0], { f: 'metal' });
    s.pill(0.042, 0.72, '#f3fff0', [0, 0.26, 0], { f: 'glow' });
    s.pill(0.068, 0.74, '#5dff9b', [0, 0.26, 0], { f: 'glass' });
    s.pill(0.1, 0.76, '#5dff9b', [0, 0.26, 0], { f: 'glass' });
    // the keys it just found
    const keys = k.part([-0.26, 0.3, 0.1]);
    keys.ring(0.07, 0.012, '#ffc02e', [0, 0, 0], { f: 'metal' });
    for (const a of [-0.35, 0.3]) {
      keys.box(0.03, 0.17, 0.014, '#ffd873', [a * 0.35, -0.16, 0], { r: [0, 0, a], f: 'metal' });
      keys.ring(0.035, 0.013, '#ffd873', [a * 0.12, -0.07, 0], { f: 'metal' });
      keys.box(0.05, 0.02, 0.014, '#ffd873', [a * 0.5 + 0.02, -0.22, 0], { r: [0, 0, a], f: 'metal' });
    }
    return (t) => {
      s.group.rotation.z = -0.45 + Math.sin(t * 1.5) * 0.16;
      keys.group.rotation.z = Math.sin(t * 4) * 0.2;
    };
  },

  'invisible-cloak': (k) => {
    // You can see right through it, except that you can see it.
    k.lathe([[0.11, 0.78], [0.24, 0.66], [0.3, 0.42], [0.38, 0.14], [0.46, 0]], '#9ad8ff', [0, 0, 0], { f: 'glass' });
    k.lathe([[0.12, 0.78], [0.26, 0.66], [0.33, 0.42], [0.42, 0.14], [0.5, 0]], '#c9b5ff', [0, 0, 0], { f: 'glass' });
    k.ball(0.23, '#b7d4ff', [0, 0.92, 0], { f: 'glass' });
    k.ball(0.25, '#c9b5ff', [0, 0.93, -0.02], { f: 'glass' });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2;
      k.slab(star(5, 0.035, 0.016), 0.008, '#ffe27a', [Math.cos(a) * 0.42, 0.14 + (i % 3) * 0.12 - 0.02, Math.sin(a) * 0.42 * (1 - (i % 3) * 0.1)], { f: 'glow', r: [0, PI / 2 - a, 0] });
    }
    k.ball(0.035, '#ffc02e', [0, 0.76, 0.14], { f: 'metal' });
    k.eyes([0, 0.93, 0.14], 0.05, 0.16);
    // the feet give it away
    const feet = [-1, 1].map((s) => {
      const f = k.part([s * 0.14, 0.02, 0.18]);
      f.ball(0.1, '#e0263b', [0, 0, 0.04], { s: [0.8, 0.6, 1.5], f: 'gloss' });
      f.box(0.14, 0.025, 0.26, '#ffffff', [0, -0.055, 0.04]);
      return f.group;
    });
    return (t) => feet.forEach((f, i) => void (f.rotation.x = -Math.max(0, Math.sin(t * 3 + i * PI)) * 0.4));
  },

  'portal-mug': (k) => {
    k.lathe([[0, 0.02], [0.26, 0.02], [0.29, 0.08], [0.29, 0.62], [0.26, 0.62], [0.25, 0.5], [0, 0.5]], '#2b2d6e', [0, 0, 0], { f: 'gloss' });
    k.ring(0.16, 0.045, '#2b2d6e', [0.32, 0.33, 0], { f: 'gloss', s: [0.9, 1.1, 1] });
    k.ring(0.17, 0.028, '#ff8a1f', [0, 0.32, 0.275], { f: 'glow', s: [0.8, 1.1, 1] });
    k.ball(0.16, '#120a2c', [0, 0.32, 0.24], { s: [0.8, 1.1, 0.35] });
    const swirl = k.part([0, 0.53, 0]);
    for (let i = 0; i < 3; i++) swirl.ring(0.07 + i * 0.065, 0.02, ['#b9f3ff', '#4cc9ff', '#2b7bff'][i]!, [0, 0, 0], { r: [PI / 2, 0, i * 2], f: 'glow' }, PI * 1.4);
    // the coffee comes back somewhere else
    const other = k.part([-0.1, 1.02, 0]);
    other.ring(0.17, 0.028, '#4cc9ff', [0, 0, 0], { r: [PI / 2 + 0.2, 0, 0], f: 'glow' });
    other.cyl(0.15, 0.15, 0.01, '#120a2c', [0, 0.005, 0], { r: [0.2, 0, 0] });
    const drops = [0, 1, 2].map(() => {
      const d = k.part([-0.1, 0.9, 0]);
      d.ball(0.04, '#6b3415', [0, 0, 0], { f: 'gloss', s: [0.9, 1.3, 0.9] });
      return d.group;
    });
    return (t) => {
      swirl.group.rotation.y = -t * 3;
      other.group.rotation.y = t * 2;
      drops.forEach((d, i) => {
        const u = (t * 0.8 + i / 3) % 1;
        d.position.y = 1.0 - u * u * 0.46;
      });
    };
  },

  'confetti-umbrella': (k) => {
    const colors = ['#ff5c86', '#ffc02e', '#2bb6c9', '#6b3fd4', '#ff5c86', '#ffc02e', '#2bb6c9', '#6b3fd4'];
    const top = k.part([0, 0.72, 0]);
    colors.forEach((c, i) => {
      top.add(new THREE.SphereGeometry(0.5, 8, 12, (i / 8) * PI * 2, PI / 4, 0, PI * 0.42), c, [0, -0.1, 0], { s: [1, 0.8, 1], f: 'gloss' });
      top.add(new THREE.SphereGeometry(0.49, 8, 12, (i / 8) * PI * 2, PI / 4, 0, PI * 0.42).scale(1, 1, -1), '#3b0d26', [0, -0.105, 0], { s: [1, 0.8, 1] });
      const a = (i / 8) * PI * 2;
      top.ball(0.02, '#ffffff', [Math.cos(a) * 0.485, 0, Math.sin(a) * 0.485]);
    });
    top.cone(0.025, 0.1, '#ffffff', [0, 0.34, 0]);
    k.cyl(0.018, 0.018, 0.86, '#f0d9b5', [0, 0.52, 0], { f: 'gloss' });
    k.ring(0.075, 0.026, '#e0263b', [0.075, 0.09, 0], { r: [0, 0, PI], f: 'gloss' }, PI);
    const bits = Array.from({ length: 4 }, (_, i) => {
      const p = k.part([0, 0.4, 0]);
      for (let j = 0; j < 9; j++) {
        const a = j * 2.4 + i * 0.7;
        const r = 0.1 + ((j * 7 + i * 5) % 9) * 0.035;
        p.box(0.035, 0.005, 0.022, colors[(i + j) % 4]!, [Math.cos(a) * r, ((j * 31 + i * 17) % 20) / 100, Math.sin(a) * r], { r: [j, i, j * 2], f: 'glow' });
      }
      return p.group;
    });
    return (t) => {
      top.group.rotation.y = t * 0.8;
      bits.forEach((b, i) => {
        const u = (t * 0.35 + i / 4) % 1;
        b.position.y = 0.62 - u * 0.7;
        b.rotation.y = t + i;
        b.scale.setScalar(Math.min(1, Math.sin(u * PI) * 2.5) + 0.001);
      });
    };
  },

  'personal-cloud': (k) => {
    const c = k.part([0, 0.86, 0]);
    for (const [x, y, z, r] of [[0, 0, 0, 0.23], [-0.23, -0.04, 0, 0.17], [0.23, -0.04, 0, 0.18], [0.1, 0.12, -0.02, 0.18], [-0.11, 0.1, 0, 0.17], [0, -0.06, 0.1, 0.17]] as const) {
      c.ball(r, '#dfe9ff', [x, y, z]);
    }
    c.eyes([0, 0.01, 0.235], 0.036, 0.17);
    c.frown([0, -0.1, 0.262], 0.035, 0.01);
    for (const s of [-1, 1]) c.ball(0.035, '#ff9fba', [s * 0.15, -0.04, 0.215], { s: [1, 0.6, 0.4] });
    const rain = [0, 1, 2].map((i) => {
      const p = k.part([0, 0.6, 0]);
      for (let j = 0; j < 5; j++) {
        const a = j * 1.26 + i;
        p.ball(0.016, '#4cb8ff', [Math.cos(a) * (0.06 + j * 0.028), ((j * 3 + i) % 5) * 0.03, Math.sin(a) * 0.1], { s: [0.8, 2, 0.8], f: 'gloss' });
      }
      return p.group;
    });
    k.cyl(0.17, 0.12, 0.2, '#e8734a', [0, 0.1, 0]);
    k.cyl(0.19, 0.19, 0.045, '#d25e36', [0, 0.2, 0]);
    k.cyl(0.16, 0.16, 0.01, '#4a2512', [0, 0.224, 0]);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * PI * 2;
      k.hose([[0, 0.22, 0], [Math.cos(a) * 0.1, 0.4, Math.sin(a) * 0.1], [Math.cos(a) * 0.25, 0.36, Math.sin(a) * 0.25]], 0.018, '#2f9e57');
      k.ball(0.05, '#3fbf6d', [Math.cos(a) * 0.25, 0.36, Math.sin(a) * 0.25], { s: [1.2, 0.45, 1.2] });
    }
    return (t) => {
      c.group.position.x = Math.sin(t * 0.9) * 0.04;
      rain.forEach((r, i) => {
        const u = (t * 1.1 + i / 3) % 1;
        r.position.y = 0.66 - u * 0.36;
        r.scale.setScalar(u > 0.92 ? 0.01 : 1);
      });
    };
  },

  'nap-license': (k) => {
    // a licence asleep on its own pillow
    k.soft(0.86, 0.22, 0.56, 0.1, '#7c6cf0', [0, 0.1, 0]);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) k.ball(0.05, '#ffc02e', [x * 0.42, 0.1, z * 0.27]);
    const card = k.part([0, 0.42, 0.02]);
    card.group.rotation.x = -0.35;
    card.soft(0.7, 0.46, 0.03, 0.014, '#fffdf2');
    card.print(0.66, 0.42, (c, w, h) => {
      c.fillStyle = '#cfe9ff';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#2b2d6e';
      c.fillRect(0, 0, w, h * 0.22);
      text(c, 'NAP LICENSE', w / 2, h * 0.12, h * 0.16, w * 0.9, '#ffffff');
      text(c, 'CLASS Z', w * 0.69, h * 0.4, h * 0.15, w * 0.5, '#2b2d6e');
      text(c, 'Expires: never', w * 0.69, h * 0.6, h * 0.1, w * 0.5, '#2b2d6e');
      text(c, 'Anywhere. Anytime.', w * 0.69, h * 0.78, h * 0.1, w * 0.5, '#2b2d6e');
      c.fillStyle = '#ffd2a8';
      c.beginPath();
      c.arc(w * 0.22, h * 0.6, h * 0.23, 0, PI * 2);
      c.fill();
      c.strokeStyle = '#3b0d26';
      c.lineWidth = h * 0.025;
      for (const s of [-1, 1]) {
        c.beginPath();
        c.arc(w * 0.22 + s * h * 0.09, h * 0.56, h * 0.05, 0.2, PI - 0.2);
        c.stroke();
      }
      text(c, 'o', w * 0.22, h * 0.71, h * 0.12, w, '#3b0d26');
    }, [0, 0, 0.019]);
    const zs = [0, 1, 2].map((i) => {
      const z = k.part([0.3, 0.7, 0.05]);
      const s = 0.06 + i * 0.015;
      z.box(s * 2, s * 0.45, 0.02, '#ffffff', [0, s, 0], { f: 'glow' });
      z.box(s * 2, s * 0.45, 0.02, '#ffffff', [0, -s, 0], { f: 'glow' });
      z.box(s * 2.4, s * 0.45, 0.02, '#ffffff', [0, 0, 0], { r: [0, 0, 0.8], f: 'glow' });
      return z.group;
    });
    return (t) => {
      card.group.position.y = 0.42 + Math.sin(t * 1.6) * 0.02;
      zs.forEach((z, i) => {
        const u = (t * 0.28 + i / 3) % 1;
        z.position.set(0.28 + u * 0.16, 0.62 + u * 0.4, 0.05);
        z.scale.setScalar(Math.sin(u * PI) + 0.001);
        z.rotation.z = Math.sin(t + i) * 0.2;
      });
    };
  },

  'proud-toaster': (k) => {
    k.soft(0.74, 0.5, 0.42, 0.13, '#36b5a2', [0, 0.32, 0], { f: 'gloss' });
    k.soft(0.7, 0.08, 0.4, 0.03, '#26202e', [0, 0.07, 0]);
    for (const z of [-0.08, 0.08]) k.box(0.52, 0.02, 0.08, '#1d0a16', [0, 0.566, z]);
    k.eyes([0, 0.38, 0.215], 0.05, 0.24);
    k.smile([0, 0.31, 0.216], 0.07);
    for (const s of [-1, 1]) k.ball(0.05, '#ff9fba', [s * 0.2, 0.3, 0.2], { s: [1, 0.6, 0.3] });
    k.box(0.05, 0.03, 0.1, '#ffc02e', [0.39, 0.44, 0], { f: 'gloss' });
    k.cyl(0.035, 0.035, 0.03, '#ffc02e', [0.39, 0.26, 0], { r: [0, 0, PI / 2], f: 'gloss' });
    const toast = [-0.08, 0.08].map((z) => {
      const p = k.part([0, 0.6, z]);
      p.soft(0.36, 0.32, 0.05, 0.024, '#c67b33');
      p.soft(0.31, 0.27, 0.056, 0.026, '#f5cf8e');
      for (const s of [-1, 1]) p.ball(0.07, '#c67b33', [s * 0.12, 0.14, 0], { s: [1, 0.8, 0.35] });
      p.shape(heart(0.065), 0.01, '#e0263b', [0, 0, 0.032], { f: 'gloss' });
      return p.group;
    });
    // two thumbs up
    const arms = [-1, 1].map((s) => {
      const a = k.part([s * 0.37, 0.3, 0.08]);
      a.hose([[0, 0, 0], [s * 0.14, -0.02, 0.06], [s * 0.17, 0.12, 0.1]], 0.022, '#26202e');
      a.ball(0.06, '#ffffff', [s * 0.17, 0.15, 0.1]);
      a.pill(0.022, 0.06, '#ffffff', [s * 0.16, 0.22, 0.1]);
      return a.group;
    });
    return (t) => {
      toast.forEach((p, i) => void (p.position.y = 0.6 + Math.abs(Math.sin(t * 2.2 + i * 0.4)) * 0.12));
      arms.forEach((a, i) => void (a.rotation.z = Math.sin(t * 4.4) * 0.12 * (i ? 1 : -1)));
    };
  },

  'tiny-ufo': (k) => {
    const ship = k.part([0, 0.84, 0]);
    ship.ball(0.46, '#a9b4d0', [0, 0, 0], { s: [1, 0.26, 1], f: 'metal' });
    ship.ring(0.42, 0.035, '#6b3fd4', [0, 0, 0], { r: [PI / 2, 0, 0], f: 'gloss' });
    ship.ball(0.2, '#bff7ff', [0, 0.1, 0], { f: 'glass' });
    ship.ball(0.1, '#6fdc5b', [0, 0.14, 0], { s: [1, 1.1, 1] });
    ship.eyes([0, 0.16, 0.085], 0.032, 0.085);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2;
      ship.ball(0.032, i % 2 ? '#ffe27a' : '#ff5ca8', [Math.cos(a) * 0.42, -0.02, Math.sin(a) * 0.42], { f: 'glow' });
    }
    k.cyl(0.14, 0.36, 0.68, '#d8ff9a', [0, 0.42, 0], { f: 'glass' });
    k.cyl(0.4, 0.42, 0.05, '#3fa34d', [0, 0.04, 0]);
    const cow = k.part([0, 0.36, 0]);
    cow.soft(0.28, 0.18, 0.16, 0.07, '#ffffff');
    cow.ball(0.05, '#26202e', [-0.06, 0.05, 0.06], { s: [1.2, 1, 0.6] });
    cow.ball(0.045, '#26202e', [0.06, -0.02, 0.065], { s: [1, 1.2, 0.5] });
    cow.ball(0.085, '#ffffff', [0.17, 0.09, 0.02]);
    cow.ball(0.055, '#ffb3c7', [0.23, 0.06, 0.03], { s: [0.8, 0.8, 1.1] });
    cow.ball(0.014, '#1d0a16', [0.21, 0.13, 0.08], { f: 'gloss' });
    for (const s of [-1, 1]) cow.cone(0.018, 0.05, '#f0d9b5', [0.15, 0.18, 0.02 + s * 0.05]);
    for (const x of [-0.09, 0.09]) for (const z of [-0.05, 0.05]) cow.cyl(0.026, 0.026, 0.12, '#ffffff', [x, -0.12, z], { r: [0, 0, x * 2] });
    return (t) => {
      ship.group.rotation.y = t * 0.8;
      ship.group.rotation.z = Math.sin(t * 1.7) * 0.07;
      cow.group.position.y = 0.36 + Math.sin(t * 1.3) * 0.07;
      cow.group.rotation.z = Math.sin(t * 0.9) * 0.35;
      cow.group.rotation.y = Math.sin(t * 0.6) * 0.6;
    };
  },

  'retired-monster': (k) => {
    const fur = '#5b4bd6';
    k.ball(0.36, fur, [0, 0.4, 0], { s: [1.08, 1.05, 0.92] });
    for (let i = 0; i < 46; i++) {
      const y = 1 - (i / 45) * 1.7;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const a = i * 2.4;
      if (Math.sin(a) * r > 0.55 && y > -0.4 && y < 0.75) continue; // keep the face clear
      k.cone(0.06, 0.13, i % 3 ? fur : '#7a6cf0', [Math.cos(a) * r * 0.38, 0.4 + y * 0.37, Math.sin(a) * r * 0.33], {
        r: [Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2],
      });
    }
    for (const s of [-1, 1]) {
      k.cone(0.06, 0.18, '#ffc02e', [s * 0.2, 0.82, 0], { r: [0, 0, -s * 0.4], f: 'gloss' });
      k.ball(0.1, fur, [s * 0.17, 0.05, 0.12], { s: [1, 0.6, 1.3] });
    }
    k.ball(0.12, '#ffffff', [-0.1, 0.52, 0.27], { f: 'gloss' });
    k.ball(0.085, '#ffffff', [0.13, 0.5, 0.29], { f: 'gloss' });
    k.ball(0.045, '#1d0a16', [-0.08, 0.5, 0.375], { f: 'gloss' });
    k.ball(0.036, '#1d0a16', [0.13, 0.49, 0.365], { f: 'gloss' });
    k.hose([[-0.14, 0.33, 0.33], [0, 0.29, 0.36], [0.14, 0.33, 0.33]], 0.014, '#1d0a16');
    for (const x of [-0.06, 0.06]) k.cone(0.026, 0.06, '#ffffff', [x, 0.275, 0.36], { r: [PI, 0, 0], f: 'gloss' });
    // nightcap, mug, blanket
    k.cone(0.2, 0.4, '#e0263b', [0.05, 0.95, 0], { r: [0, 0, -0.35] });
    k.ball(0.06, '#ffffff', [0.14, 1.14, 0]);
    k.ring(0.17, 0.045, '#ffffff', [-0.01, 0.79, 0], { r: [PI / 2, 0.3, 0] });
    k.soft(0.8, 0.14, 0.62, 0.06, '#ff9fba', [0, 0.03, 0]);
    const mug = k.part([0.4, 0.34, 0.26]);
    mug.cyl(0.07, 0.065, 0.13, '#ffffff', [0, 0, 0], { f: 'gloss' });
    mug.ring(0.04, 0.012, '#ffffff', [0.08, 0, 0], { f: 'gloss' });
    mug.cyl(0.06, 0.06, 0.01, '#6b3415', [0, 0.064, 0]);
    mug.ball(0.07, fur, [-0.08, -0.02, 0]);
    k.hose([[0.3, 0.36, 0.08], [0.38, 0.28, 0.16], [0.34, 0.32, 0.25]], 0.05, fur);
    return (t) => void (mug.group.position.y = 0.34 + Math.max(0, Math.sin(t * 1.2)) * 0.05);
  },

  'santa-letter': (k) => {
    const e = k.part([0, 0.5, 0]);
    e.soft(0.96, 0.64, 0.04, 0.018, '#fff5e1');
    for (let i = 0; i < 12; i++) {
      for (const y of [-0.305, 0.305]) e.box(0.052, 0.034, 0.046, i % 2 ? '#e0263b' : '#1f7a4d', [-0.44 + i * 0.08, y, 0], { r: [0, 0, -0.5] });
    }
    e.print(0.88, 0.54, (c, w, h) => {
      text(c, 'TO: SANTA', w * 0.3, h * 0.3, h * 0.13, w * 0.5, '#3b0d26');
      text(c, 'North Pole', w * 0.3, h * 0.46, h * 0.11, w * 0.5, '#3b0d26');
      c.save();
      c.translate(w * 0.55, h * 0.68);
      c.rotate(-0.16);
      c.strokeStyle = '#d3152f';
      c.lineWidth = h * 0.022;
      c.strokeRect(-w * 0.38, -h * 0.16, w * 0.76, h * 0.32);
      text(c, 'RETURN TO SENDER', 0, -h * 0.055, h * 0.13, w * 0.72, '#d3152f');
      text(c, 'insufficient chimney', 0, h * 0.075, h * 0.1, w * 0.7, '#d3152f');
      c.restore();
    }, [0, 0, 0.022]);
    e.box(0.15, 0.18, 0.02, '#e0263b', [0.36, 0.17, 0.016]);
    e.cone(0.05, 0.11, '#ffffff', [0.36, 0.17, 0.03], { s: [1, 1, 0.2] });
    for (const s of [-1, 1]) {
      const wing = e.part([s * 0.48, 0.1, -0.02]);
      for (let i = 0; i < 3; i++) wing.ball(0.12 - i * 0.02, '#ffffff', [s * (0.08 + i * 0.035), 0.02 - i * 0.07, 0], { s: [1.4, 0.45, 0.3], r: [0, 0, s * 0.35] });
      wing.group.name = s < 0 ? 'l' : 'r';
    }
    return (t) => {
      e.group.rotation.z = Math.sin(t * 1.4) * 0.06;
      e.group.traverse((o) => {
        if (o.name === 'l') o.rotation.y = Math.sin(t * 9) * 0.6;
        if (o.name === 'r') o.rotation.y = -Math.sin(t * 9) * 0.6;
      });
    };
  },

  'grow-mushroom': (k) => {
    const m = k.part();
    m.lathe([[0, 0], [0.2, 0], [0.24, 0.1], [0.19, 0.3], [0.17, 0.42], [0, 0.42]], '#fff1d6');
    m.add(new THREE.SphereGeometry(0.46, 32, 16, 0, PI * 2, 0, PI / 2), '#7a35c9', [0, 0.36, 0], { s: [1, 1.05, 1], f: 'gloss' });
    m.cyl(0.455, 0.2, 0.08, '#ffdca8', [0, 0.325, 0]);
    for (const [a, b, r] of [[0.4, 0.75, 0.11], [2.0, 0.65, 0.1], [3.4, 0.8, 0.12], [4.9, 0.7, 0.09], [1.2, 0.15, 0.1], [5.7, 0.35, 0.07], [2.8, 0.3, 0.07]] as const) {
      const p = new THREE.Vector3().setFromSphericalCoords(0.46, b * 1.25, a);
      m.ball(r, '#ffe27a', [p.x, 0.36 + p.y * 1.05, p.z], { s: [1, 1, 1].map((v) => v * 0.8) as V3, f: 'gloss' });
    }
    m.eyes([0, 0.22, 0.195], 0.036, 0.13);
    m.smile([0, 0.15, 0.215], 0.035, 0.01);
    for (const s of [-1, 1]) m.ball(0.03, '#ff9fba', [s * 0.12, 0.15, 0.18], { s: [1, 0.6, 0.4] });
    const plus = k.part([0.42, 0.95, 0]);
    plus.box(0.2, 0.06, 0.05, '#5dff9b', [0, 0, 0], { f: 'glow' });
    plus.box(0.06, 0.2, 0.05, '#5dff9b', [0, 0, 0], { f: 'glow' });
    return (t) => {
      const grow = 0.86 + Math.round((Math.sin(t * 1.7) * 0.5 + 0.5) * 3) * 0.05; // it grows in game-like steps
      m.group.scale.set(grow, grow * (1 + Math.sin(t * 9) * 0.012), grow);
      plus.group.position.y = 0.95 + Math.sin(t * 3) * 0.03;
      plus.group.rotation.y = t * 2;
    };
  },

  'dinner-dice': (k) => {
    const die = k.part([0, 0.5, 0]);
    const R = 0.46;
    die.add(new THREE.IcosahedronGeometry(R, 0), '#d81f38', [0, 0, 0], { f: 'gloss' });
    const geo = new THREE.IcosahedronGeometry(R, 0);
    const pos = geo.attributes.position!;
    const faces = ['TACOS', '3', 'PIZZA', '20', 'SUSHI', '7', 'SOUP', '14', 'RAMEN', '1', 'CURRY', '9', 'EGGS', '18', 'PASTA', '5', 'BBQ', '11', 'SALAD', '2'];
    for (let i = 0; i < pos.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((j) => new THREE.Vector3().fromBufferAttribute(pos, i + j)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3];
      const center = a.clone().add(b).add(c).divideScalar(3);
      const n = center.clone().normalize();
      const up = a.clone().sub(center).normalize();
      const right = up.clone().cross(n);
      const rot = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, n));
      const label = faces[i / 3]!;
      die.print(0.24, 0.24, (x, w, h) => text(x, label, w / 2, h * 0.54, h * (label.length > 2 ? 0.4 : 0.6), w * 0.96, '#fff3c4'), center.clone().multiplyScalar(1.012).toArray() as V3, {
        r: [rot.x, rot.y, rot.z],
      });
      for (const [p, q] of [[a, b], [b, c], [c, a]] as const) {
        const mid = p.clone().add(q).multiplyScalar(0.5);
        const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.clone().sub(p).normalize()));
        die.cyl(0.011, 0.011, p.distanceTo(q), '#ffc02e', mid.toArray() as V3, { r: [e.x, e.y, e.z], f: 'metal' });
      }
    }
    geo.dispose();
    return (t) => {
      // rolls, then stops to think
      const u = t % 4;
      const roll = Math.floor(t / 4) + Math.min(1, u / 1.2);
      const ease = roll - Math.sin(roll * PI * 2) / (PI * 2);
      die.group.rotation.set(ease * PI * 2, ease * PI, 0.36);
      die.group.position.y = 0.5 + (u < 1.2 ? Math.sin((u / 1.2) * PI) * 0.12 : 0);
    };
  },

  'singing-plant': (k) => {
    k.lathe([[0, 0], [0.2, 0], [0.27, 0.28], [0.31, 0.28], [0.31, 0.35], [0.26, 0.35], [0.25, 0.31], [0, 0.31]], '#e8734a');
    k.cyl(0.25, 0.25, 0.02, '#4a2512', [0, 0.315, 0]);
    k.eyes([0, 0.17, 0.235], 0.034, 0.16);
    k.smile([0, 0.11, 0.232], 0.04, 0.011);
    const p = k.part([0, 0.3, 0]);
    p.hose([[0, 0, 0], [0.04, 0.2, 0], [-0.02, 0.4, 0.02], [0, 0.52, 0.05]], 0.032, '#2f9e57');
    for (const s of [-1, 1]) {
      p.ball(0.15, '#3fbf6d', [s * 0.17, 0.14, 0], { s: [1.2, 0.25, 0.6], r: [0, 0, s * 0.5] });
      p.ball(0.12, '#2f9e57', [s * 0.14, 0.3, 0.02], { s: [1.2, 0.25, 0.6], r: [0, 0, s * 0.7] });
    }
    const flower = p.part([0, 0.6, 0.06]);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * PI * 2;
      flower.ball(0.1, '#ff5ca8', [Math.cos(a) * 0.18, Math.sin(a) * 0.18, 0], { s: [1.1, 0.6, 0.35], r: [0, 0, a] });
    }
    flower.ball(0.145, '#ffd21f', [0, 0, 0.02], { s: [1, 1, 0.6] });
    flower.eyes([0, 0.045, 0.1], 0.024, 0.1);
    const mouth = flower.part([0, -0.05, 0.1]);
    mouth.ball(0.045, '#8c1d3a', [0, 0, 0], { s: [1, 1, 0.4] });
    const notes = [0, 1].map((i) => {
      const n = k.part([0.3, 0.9, 0.1]);
      const color = i ? '#8fe3ff' : '#ffe27a';
      n.ball(0.035, color, [0, 0, 0], { s: [1.2, 0.9, 0.6], f: 'glow' });
      n.box(0.012, 0.13, 0.012, color, [0.034, 0.065, 0], { f: 'glow' });
      n.box(0.06, 0.024, 0.012, color, [0.06, 0.12, 0], { r: [0, 0, -0.4], f: 'glow' });
      return n.group;
    });
    return (t) => {
      p.group.rotation.z = Math.sin(t * 2.5) * 0.13;
      mouth.group.scale.set(1, 0.5 + Math.abs(Math.sin(t * 5)) * 0.9, 1);
      notes.forEach((n, i) => {
        const u = (t * 0.45 + i / 2) % 1;
        n.position.set(0.18 + u * 0.22 + Math.sin(u * 9) * 0.03, 0.85 + u * 0.36, 0.1);
        n.scale.setScalar(Math.sin(u * PI) * 1.1 + 0.001);
      });
    };
  },

  'dance-button': (k) => {
    k.soft(0.72, 0.2, 0.72, 0.05, '#ffd21f', [0, 0.1, 0], { f: 'gloss' });
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) k.box(0.085, 0.21, 0.012, '#26202e', [-0.27 + i * 0.18, 0.1, s * 0.357], { r: [0, 0, 0.5], s: [1, 0.8, 1] });
    k.cyl(0.28, 0.3, 0.07, '#c9d1d9', [0, 0.22, 0], { f: 'metal' });
    const b = k.part([0, 0.25, 0]);
    b.cyl(0.23, 0.24, 0.1, '#b3122b', [0, 0.03, 0], { f: 'gloss' });
    b.ball(0.235, '#ff2d46', [0, 0.07, 0], { s: [1, 0.48, 1], f: 'gloss' });
    const sign = k.part([0, 0.62, -0.2]);
    sign.soft(0.66, 0.26, 0.04, 0.018, '#3b0d26');
    sign.print(0.62, 0.22, (c, w, h) => {
      text(c, 'IN CASE OF', w / 2, h * 0.28, h * 0.3, w * 0.9, '#ffffff');
      text(c, 'BOREDOM', w / 2, h * 0.68, h * 0.46, w * 0.94, '#ffd21f');
    }, [0, 0, 0.022]);
    for (const s of [-1, 1]) k.cyl(0.014, 0.014, 0.36, '#c9d1d9', [s * 0.26, 0.36, -0.22], { f: 'metal' });
    const ball = k.part([0, 1.0, 0]);
    ball.add(new THREE.IcosahedronGeometry(0.15, 2), '#e6ecff', [0, 0, 0], { f: 'metal' });
    for (let i = 0; i < 14; i++) {
      const v = new THREE.Vector3().setFromSphericalCoords(0.152, Math.acos(1 - (2 * (i + 0.5)) / 14), i * 2.4);
      ball.ball(0.022, ['#ff5ca8', '#8fe3ff', '#ffe27a'][i % 3]!, v.toArray() as V3, { f: 'glow' });
    }
    return (t) => {
      const beat = Math.max(0, Math.sin(t * PI * 2)) ** 3;
      b.group.position.y = 0.25 - beat * 0.06;
      ball.group.rotation.y = t * 2;
      sign.group.rotation.z = Math.sin(t * PI) * 0.06;
    };
  },

  'pet-rock': (k) => {
    k.add(new THREE.IcosahedronGeometry(0.4, 3), '#8f8a99', [0, 0.32, 0], { s: [1.15, 0.8, 0.95] });
    for (const [x, y, z, r] of [[-0.3, 0.45, 0.16, 0.05], [0.33, 0.25, 0.16, 0.06], [0.16, 0.57, 0.1, 0.04], [-0.2, 0.15, 0.28, 0.04]] as const) k.ball(r, '#a8a3b0', [x, y, z], { s: [1, 0.8, 0.5] });
    for (const s of [-1, 1]) {
      k.soft(0.25, 0.15, 0.05, 0.024, '#16101c', [s * 0.145, 0.41, 0.36], { f: 'gloss', r: [0, s * 0.2, 0] });
      k.box(0.07, 0.016, 0.01, '#ffffff', [s * 0.145 - 0.04, 0.44, 0.39], { r: [0, s * 0.2, 0.5], f: 'glow' });
      k.hose([[s * 0.26, 0.43, 0.33], [s * 0.42, 0.45, 0.12], [s * 0.43, 0.42, -0.02]], 0.014, '#16101c', { f: 'gloss' });
    }
    k.box(0.06, 0.025, 0.04, '#16101c', [0, 0.43, 0.385], { f: 'gloss' });
    k.hose([[-0.08, 0.24, 0.375], [0, 0.22, 0.39], [0.11, 0.26, 0.37]], 0.012, '#2b2533');
    const cv = k.part([0.5, 0.34, 0.12]);
    cv.group.rotation.set(0, -0.35, -0.1);
    cv.box(0.34, 0.46, 0.012, '#ffffff');
    cv.print(0.33, 0.45, (c, w, h) => {
      text(c, 'RÉSUMÉ', w / 2, h * 0.12, h * 0.11, w * 0.9, '#3b0d26');
      ['Sitting', 'Staying', 'Very stable', '4M yrs exp.'].forEach((s, i) => text(c, s, w / 2, h * (0.32 + i * 0.16), h * 0.085, w * 0.9, '#3b0d26'));
    }, [0, 0, 0.0075]);
    return (t) => void (cv.group.rotation.z = -0.1 + Math.sin(t * 2) * 0.05);
  },

  'fridge-map': (k) => {
    k.print(0.9, 0.62, (c, w, h) => {
      c.fillStyle = '#f0cf8e';
      c.beginPath();
      for (let i = 0; i <= 60; i++) {
        const a = (i / 60) * PI * 2;
        const sq = Math.min(1 / Math.abs(Math.cos(a) || 1e-6), 1 / Math.abs(Math.sin(a) || 1e-6));
        const r = sq * (0.955 + Math.sin(i * 5.3) * 0.022);
        c.lineTo(w / 2 + (Math.cos(a) * r * w) / 2, h / 2 + (Math.sin(a) * r * h) / 2);
      }
      c.fill();
      c.strokeStyle = '#7a4320';
      c.lineWidth = h * 0.022;
      c.setLineDash([h * 0.05, h * 0.045]);
      c.beginPath();
      c.moveTo(w * 0.12, h * 0.78);
      c.bezierCurveTo(w * 0.35, h * 0.95, w * 0.25, h * 0.35, w * 0.5, h * 0.45);
      c.bezierCurveTo(w * 0.68, h * 0.52, w * 0.66, h * 0.72, w * 0.8, h * 0.62);
      c.stroke();
      c.setLineDash([]);
      text(c, 'couch', w * 0.18, h * 0.64, h * 0.1, w, '#7a4320');
      text(c, 'the dark hallway', w * 0.42, h * 0.3, h * 0.09, w, '#7a4320');
      text(c, 'X', w * 0.85, h * 0.6, h * 0.26, w, '#d3152f');
      text(c, 'N', w * 0.1, h * 0.17, h * 0.13, w, '#7a4320');
    }, [0, 0.42, 0], { r: [-0.25, 0, 0] });
    for (const y of [-1, 1]) {
      k.cyl(0.05, 0.05, 0.94, '#e0b872', [0, 0.42 + y * 0.32, -y * 0.08], { r: [0, 0, PI / 2] });
      for (const s of [-1, 1]) k.ball(0.06, '#8c4a1f', [s * 0.5, 0.42 + y * 0.32, -y * 0.08], { f: 'gloss' });
    }
    // the treasure itself
    const f = k.part([0.3, 0.36, 0.2]);
    f.soft(0.22, 0.38, 0.18, 0.04, '#bfeaf0', [0, 0, 0], { f: 'gloss' });
    f.box(0.225, 0.008, 0.185, '#7fbfc9', [0, 0.06, 0]);
    for (const y of [0.11, -0.01]) f.box(0.016, 0.06, 0.02, '#8fa3b0', [-0.07, y, 0.1], { f: 'metal' });
    f.eyes([0.02, 0.0, 0.092], 0.018, 0.07);
    f.smile([0.02, -0.035, 0.092], 0.02, 0.006);
    const boat = k.part([-0.26, 0.3, 0.17]);
    boat.ball(0.09, '#8c4a1f', [0, 0, 0], { s: [1.4, 0.5, 0.7] });
    boat.cyl(0.008, 0.008, 0.2, '#5b2a14', [0, 0.12, 0]);
    boat.slab([[0, 0], [0.11, 0.02], [0, 0.15]], 0.008, '#ffffff', [0.01, 0.06, 0]);
    return (t) => {
      f.group.position.y = 0.36 + Math.abs(Math.sin(t * 3)) * 0.03;
      boat.group.rotation.z = Math.sin(t * 2) * 0.16;
      boat.group.position.x = -0.26 + Math.sin(t * 0.7) * 0.06;
    };
  },

  'cardboard-crown': (k) => {
    const card = '#d3a066';
    const R = 0.4;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * PI * 2;
      k.box(0.108, 0.24, 0.018, i % 2 ? card : '#c8945a', [Math.cos(a) * R, 0.16, Math.sin(a) * R], { r: [0, PI / 2 - a, 0] });
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2 + PI / 8;
      const p: V3 = [Math.cos(a) * R, 0.27, Math.sin(a) * R];
      k.slab([[-0.15, 0], [0.15, 0], [0, 0.27]], 0.018, card, p, { r: [0, PI / 2 - a, 0] });
      k.ball(0.04, '#ffc02e', [p[0], 0.56, p[2]], { f: 'metal' });
      k.cyl(0.055, 0.055, 0.025, ['#e0263b', '#2bb6c9', '#6b3fd4', '#1f9e5c'][i % 4]!, [Math.cos(a) * (R + 0.014), 0.2, Math.sin(a) * (R + 0.014)], { r: [PI / 2, 0, PI / 2 - a], f: 'gloss' });
    }
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * PI * 2;
      k.ball(0.055, '#ffffff', [Math.cos(a) * (R + 0.01), 0.04, Math.sin(a) * (R + 0.01)]);
    }
    k.print(0.26, 0.09, (c, w, h) => {
      c.fillStyle = '#e9e2c6';
      c.fillRect(0, 0, w, h);
      text(c, 'THIS SIDE UP', w / 2, h * 0.54, h * 0.6, w * 0.92, '#3b0d26');
    }, [0.04, 0.33, R + 0.03], { r: [0, 0, 0.12] });
    const top = k.part([0, 0.86, 0]);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2;
      top.slab(star(4, 0.05, 0.016), 0.01, '#ffe27a', [Math.cos(a) * 0.3, Math.sin(i * 2.2) * 0.07, Math.sin(a) * 0.3], { f: 'glow' });
    }
    return (t) => void (top.group.rotation.y = t);
  },

  'courage-potion': (k) => {
    k.lathe([[0, 0], [0.26, 0], [0.35, 0.16], [0.34, 0.34], [0.2, 0.52], [0.11, 0.6], [0.11, 0.74]], '#ffd9ec', [0, 0, 0], { f: 'glass' });
    k.lathe([[0, 0.02], [0.24, 0.02], [0.325, 0.16], [0.315, 0.32], [0.26, 0.4], [0, 0.4]], '#6b3415', [0, 0, 0], { f: 'gloss' });
    k.ring(0.12, 0.028, '#ffc02e', [0, 0.73, 0], { r: [PI / 2, 0, 0], f: 'metal' });
    k.cyl(0.1, 0.09, 0.14, '#c98f57', [0, 0.8, 0]);
    for (const [x, z] of [[-0.12, 0.08], [0.1, 0.1], [0.02, -0.08], [0.14, -0.06], [-0.05, 0.14]] as const) k.cyl(0.05, 0.05, 0.06, '#fff5f0', [x, 0.42, z], { r: [x * 3, 0, z * 3] });
    k.print(0.3, 0.24, (c, w, h) => {
      c.fillStyle = '#fff3d6';
      c.roundRect(0, 0, w, h, h * 0.12);
      c.fill();
      text(c, 'COURAGE', w / 2, h * 0.3, h * 0.28, w * 0.88, '#8c1d3a');
      text(c, 'drink warm', w / 2, h * 0.6, h * 0.16, w * 0.9, '#3b0d26');
      text(c, 'roar after', w / 2, h * 0.8, h * 0.16, w * 0.9, '#3b0d26');
    }, [0, 0.2, 0.355], { r: [0.02, 0, 0] });
    const h = k.part([0, 1.02, 0]);
    h.shape(heart(0.1), 0.04, '#ff2d55', [0, 0, 0], { f: 'glow' });
    const bubbles = [0, 1, 2, 3].map((i) => {
      const b = k.part([0, 0.5, 0]);
      b.ball(0.018 + i * 0.004, '#ffb3d1', [0, 0, 0], { f: 'glow' });
      return b.group;
    });
    return (t) => {
      const beat = 1 + Math.max(0, Math.sin(t * 5)) ** 4 * 0.22;
      h.group.scale.setScalar(beat);
      h.group.rotation.y = Math.sin(t) * 0.6;
      bubbles.forEach((b, i) => {
        const u = (t * 0.5 + i / 4) % 1;
        b.position.set(Math.sin(i * 2 + t) * 0.05, 0.46 + u * 0.25, Math.cos(i * 2 + t) * 0.05);
      });
    };
  },

  'tiny-violin': (k) => {
    const v = k.part([0, 0.42, 0]);
    v.group.rotation.z = 0.5;
    const wood = '#b5521b';
    v.cyl(0.2, 0.2, 0.08, wood, [0, -0.22, 0], { r: [PI / 2, 0, 0], f: 'gloss' });
    v.cyl(0.155, 0.155, 0.08, wood, [0, 0.06, 0], { r: [PI / 2, 0, 0], f: 'gloss' });
    v.soft(0.23, 0.24, 0.08, 0.03, wood, [0, -0.08, 0], { f: 'gloss' });
    for (const s of [-1, 1]) {
      v.cyl(0.06, 0.06, 0.084, '#ffe9c4', [s * 0.165, -0.065, 0], { r: [PI / 2, 0, 0], s: [0.7, 1, 1] });
      v.hose([[s * 0.06, 0.0, 0.045], [s * 0.075, -0.06, 0.045], [s * 0.055, -0.13, 0.045]], 0.007, '#2b0d05');
    }
    v.box(0.055, 0.62, 0.035, '#2b1208', [0, 0.28, 0.05], { f: 'gloss' });
    v.ring(0.045, 0.022, wood, [0, 0.62, 0.04], { r: [0, PI / 2, 0], f: 'gloss' });
    for (const s of [-1, 1]) for (const y of [0.52, 0.57]) v.cyl(0.011, 0.011, 0.09, '#2b1208', [s * 0.055, y, 0.04], { r: [0, 0, PI / 2] });
    v.box(0.13, 0.016, 0.05, '#ffe9c4', [0, -0.14, 0.06]);
    for (let i = 0; i < 4; i++) v.cyl(0.0035, 0.0035, 0.78, '#fff7e0', [-0.018 + i * 0.012, 0.2, 0.082], { f: 'glow' });
    // a mouse-sized musician's hand would be too much. A bow that plays itself is enough.
    const bow = k.part([0.06, 0.34, 0.14]);
    bow.group.rotation.z = -0.5;
    bow.cyl(0.013, 0.013, 0.85, '#5b2a14', [0, 0.03, 0], { r: [0, 0, PI / 2], f: 'gloss' });
    bow.cyl(0.007, 0.007, 0.8, '#ffffff', [0, -0.01, 0], { r: [0, 0, PI / 2] });
    bow.box(0.07, 0.05, 0.03, '#2b1208', [-0.36, 0.01, 0]);
    const tears = [0, 1].map(() => {
      const d = k.part([-0.2, 0.7, 0.1]);
      d.ball(0.03, '#7fd4ff', [0, 0, 0], { s: [0.8, 1.3, 0.8], f: 'gloss' });
      return d.group;
    });
    return (t) => {
      const s = Math.sin(t * 2.4);
      bow.group.position.set(0.06 + Math.cos(0.5) * s * 0.14, 0.34 - Math.sin(0.5) * s * 0.14, 0.14);
      tears.forEach((d, i) => {
        const u = (t * 0.6 + i / 2) % 1;
        d.position.set(0.34 * (i ? 1 : -1), 0.75 - u * 0.6, 0.12);
        d.scale.setScalar(Math.sin(u * PI) + 0.001);
      });
    };
  },

  'gingerbread-studio': (k) => {
    const g = '#b86a2c';
    k.soft(0.9, 0.06, 0.74, 0.028, '#ffffff', [0, 0.03, 0]);
    k.box(0.52, 0.42, 0.42, g, [0, 0.27, 0]);
    k.slab([[-0.26, 0], [0.26, 0], [0, 0.28]], 0.42, g, [0, 0.48, 0]);
    for (const s of [-1, 1]) {
      k.box(0.46, 0.05, 0.54, '#8f4c1a', [s * 0.175, 0.63, 0], { r: [0, 0, -s * 0.82] });
      k.hose(Array.from({ length: 9 }, (_, i) => [s * (0.005 + i * 0.041), 0.785 - i * 0.0385 - (i % 2) * 0.03, 0.275] as V3), 0.024, '#ffffff');
      for (let i = 0; i < 3; i++) k.ball(0.04, ['#e0263b', '#1f9e5c', '#ffc02e'][i]!, [s * (0.08 + i * 0.1), 0.79 - i * 0.107, 0.12], { f: 'gloss' });
    }
    k.soft(0.13, 0.24, 0.02, 0.008, '#e0263b', [0.12, 0.18, 0.215], { f: 'gloss' });
    k.ball(0.014, '#ffc02e', [0.16, 0.18, 0.232], { f: 'metal' });
    k.box(0.12, 0.12, 0.02, '#ffe27a', [-0.12, 0.28, 0.213], { f: 'glow' });
    k.box(0.14, 0.016, 0.03, '#ffffff', [-0.12, 0.28, 0.215]);
    k.box(0.016, 0.14, 0.03, '#ffffff', [-0.12, 0.28, 0.215]);
    k.print(0.22, 0.14, (c, w, h) => {
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, w, h);
      text(c, 'FOR RENT', w / 2, h * 0.32, h * 0.36, w * 0.9, '#d3152f');
      text(c, '$2,400/mo', w / 2, h * 0.7, h * 0.3, w * 0.9, '#3b0d26');
    }, [-0.33, 0.2, 0.33]);
    k.cyl(0.01, 0.01, 0.16, '#f0d9b5', [-0.33, 0.1, 0.325]);
    k.box(0.09, 0.2, 0.09, g, [0.17, 0.82, -0.08]);
    k.box(0.11, 0.03, 0.11, '#ffffff', [0.17, 0.92, -0.08]);
    for (const x of [0.33, 0.4]) k.cyl(0.018, 0.018, 0.26, '#ffffff', [x, 0.18, 0.27]);
    for (const [x, y] of [[0.33, 0.33], [0.4, 0.31]] as const) k.cyl(0.07, 0.07, 0.025, x < 0.36 ? '#ff5ca8' : '#2bb6c9', [x, y, 0.27 + (x - 0.33) * 0.3], { r: [PI / 2, 0, 0], f: 'gloss' });
    const smoke = [0, 1, 2].map(() => {
      const p = k.part([0.17, 0.96, -0.08]);
      p.ball(0.045, '#ffffff');
      return p.group;
    });
    return (t) =>
      smoke.forEach((p, i) => {
        const u = (t * 0.35 + i / 3) % 1;
        p.position.set(0.17 + Math.sin(u * 5) * 0.04, 0.95 + u * 0.26, -0.08);
        p.scale.setScalar(Math.sin(u * PI) + 0.001);
      });
  },

  'yeti-slippers': (k) => {
    const feet = [-1, 1].map((s) => {
      const f = k.part([s * 0.26, 0, 0]);
      f.soft(0.36, 0.06, 0.72, 0.028, '#5aa9d6', [0, 0.03, 0]);
      f.ball(0.2, '#e8f6ff', [0, 0.16, 0.14], { s: [0.95, 0.8, 1.2] });
      f.ring(0.15, 0.065, '#ffffff', [0, 0.18, -0.14], { r: [PI / 2 - 0.15, 0, 0], s: [1, 1.15, 1] });
      f.ball(0.14, '#3b4f8c', [0, 0.11, -0.14], { s: [0.9, 0.3, 1.1] });
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4;
        const u = i / 26;
        f.cone(0.045, 0.11, i % 2 ? '#ffffff' : '#d4ecfa', [Math.cos(a) * 0.17 * Math.sqrt(u), 0.31 - u * 0.13, 0.12 + Math.sin(a) * 0.21 * Math.sqrt(u)], { r: [Math.sin(a) * u, 0, -Math.cos(a) * u] });
      }
      for (const x of [-0.1, 0, 0.1]) f.cone(0.034, 0.1, '#3b4f8c', [x, 0.08, 0.42 - Math.abs(x) * 0.3], { r: [PI / 2, 0, 0], f: 'gloss' });
      f.eyes([0, 0.24, 0.31], 0.034, 0.13);
      f.hose([[-0.06, 0.155, 0.375], [0, 0.14, 0.388], [0.06, 0.155, 0.375]], 0.01, '#1d0a16');
      f.group.rotation.y = -s * 0.1;
      return f.group;
    });
    return (t) =>
      feet.forEach((f, i) => {
        const up = Math.max(0, Math.sin(t * 3.2 + i * PI));
        f.position.y = up * 0.14;
        f.rotation.x = -up * 0.28;
      });
  },

  'old-mixtape': (k) => {
    const tape = k.part([0, 0.4, 0]);
    tape.soft(0.96, 0.62, 0.11, 0.04, '#ff5c86', [0, 0, 0], { f: 'gloss' });
    tape.slab([[-0.34, 0], [0.34, 0], [0.28, 0.14], [-0.28, 0.14]], 0.13, '#d83e69', [0, -0.3, 0]);
    tape.print(0.84, 0.4, (c, w, h) => {
      c.fillStyle = '#fff8e8';
      c.roundRect(0, 0, w, h, h * 0.08);
      c.fill();
      ['#ffc02e', '#2bb6c9', '#6b3fd4'].forEach((col, i) => {
        c.fillStyle = col;
        c.fillRect(0, h * (0.62 + i * 0.09), w, h * 0.09);
      });
      text(c, 'SONGS FOR YOU', w / 2, h * 0.17, h * 0.2, w * 0.9, '#3b0d26');
    }, [0, 0.06, 0.0565]);
    tape.soft(0.5, 0.17, 0.02, 0.009, '#26202e', [0, 0.03, 0.06], { f: 'gloss' });
    for (const x of [-0.36, 0.36]) for (const y of [-0.25, 0.25]) tape.ball(0.018, '#fff1d6', [x * 1.18, y, 0.056], { f: 'metal', s: [1, 1, 0.4] });
    const reels = [-1, 1].map((s) => {
      const r = tape.part([s * 0.155, 0.03, 0.074]);
      r.ring(0.055, 0.014, '#ffffff');
      for (let i = 0; i < 6; i++) r.box(0.014, 0.03, 0.014, '#ffffff', [Math.cos((i / 3) * PI) * 0.04, Math.sin((i / 3) * PI) * 0.04, 0], { r: [0, 0, (i / 3) * PI + PI / 2] });
      return r.group;
    });
    // some of the tape escaped, as always
    k.hose([[0.2, 0.12, 0.03], [0.34, -0.06, 0.1], [0.14, -0.12, 0.14], [-0.08, -0.02, 0.12], [-0.2, -0.14, 0.08], [-0.4, -0.08, 0.1]], 0.012, '#5b2a14', { f: 'gloss' });
    return (t) => {
      reels.forEach((r) => void (r.rotation.z = -t * 2.6));
      tape.group.rotation.z = Math.sin(t * 2) * 0.05;
    };
  },

  'eternal-fruitcake': (k) => {
    k.add(new THREE.TorusGeometry(0.28, 0.17, 16, 40), '#7a3a14', [0, 0.2, 0], { r: [PI / 2, 0, 0], s: [1, 1, 1.15] });
    k.add(new THREE.TorusGeometry(0.28, 0.15, 16, 40), '#fff7f0', [0, 0.27, 0], { r: [PI / 2, 0, 0], s: [1, 1, 0.85], f: 'gloss' });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2 + 0.2;
      k.pill(0.035, 0.05 + (i % 3) * 0.04, '#fff7f0', [Math.cos(a) * 0.435, 0.22 - (i % 3) * 0.02, Math.sin(a) * 0.435], { f: 'gloss' });
    }
    const bits = ['#e0263b', '#1f9e5c', '#ffc02e', '#8c1d3a', '#ff8a1f'];
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4;
      const r = 0.2 + ((i * 7) % 10) * 0.017;
      k.ball(0.036, bits[i % 5]!, [Math.cos(a) * r, 0.4 - Math.abs(r - 0.28) * 0.5, Math.sin(a) * r], { f: 'gloss' });
    }
    k.cyl(0.54, 0.46, 0.04, '#cfd8e6', [0, 0.01, 0], { f: 'metal' });
    // the knife lost
    const knife = k.part([0.3, 0.5, 0.2]);
    knife.group.rotation.set(0.2, 0.4, -0.35);
    knife.box(0.05, 0.16, 0.012, '#e6ecf5', [0, 0.06, 0], { f: 'metal' });
    knife.box(0.05, 0.11, 0.012, '#e6ecf5', [0.05, 0.17, 0], { r: [0, 0, -0.9], f: 'metal' });
    knife.soft(0.06, 0.2, 0.035, 0.015, '#26202e', [0.17, 0.25, 0], { r: [0, 0, -1.1], f: 'gloss' });
    const medal = k.part([0, 0.16, 0.47]);
    medal.cyl(0.1, 0.1, 0.025, '#ffc02e', [0, 0, 0], { r: [PI / 2, 0, 0], f: 'metal' });
    medal.slab(star(5, 0.06, 0.028), 0.012, '#fff1b0', [0, 0, 0.02], { f: 'gloss' });
    for (const s of [-1, 1]) medal.box(0.04, 0.12, 0.01, s < 0 ? '#e0263b' : '#2b7bff', [s * 0.03, 0.12, -0.005], { r: [0, 0, -s * 0.3] });
    return (t) => {
      knife.group.rotation.z = -0.35 + Math.sin(t * 22) * 0.03 * Math.max(0, Math.sin(t * 1.3));
      medal.group.rotation.z = Math.sin(t * 2) * 0.12;
    };
  },

  // Not in the lootbox: this is what is inside a thank-you link.
  'thank-you': (k) => {
    const h = k.part([0, 0.5, 0]);
    h.shape(heart(0.36), 0.2, '#ff2d55', [0, 0, 0], { f: 'gloss' });
    h.eyes([0, 0.07, 0.135], 0.045, 0.2);
    h.smile([0, -0.02, 0.135], 0.06, 0.013);
    for (const s of [-1, 1]) h.ball(0.045, '#ff9fba', [s * 0.18, -0.02, 0.12], { s: [1, 0.6, 0.3] });
    const arms = [-1, 1].map((s) => {
      const a = h.part([s * 0.4, 0.05, 0]);
      a.hose([[0, 0, 0], [s * 0.12, 0.02, 0.05], [s * 0.2, 0.15, 0.08]], 0.028, '#b3122b');
      a.ball(0.085, '#1f9e5c', [s * 0.21, 0.22, 0.08]);
      a.pill(0.03, 0.05, '#1f9e5c', [s * 0.13, 0.2, 0.1], { r: [0, 0, s * 0.7] });
      a.ring(0.055, 0.022, '#ffffff', [s * 0.2, 0.14, 0.08], { r: [PI / 2, 0, 0] });
      return a.group;
    });
    santaHat(h, [0.02, 0.28, 0], 0.15);
    return (t) => {
      h.group.scale.setScalar(1 + Math.max(0, Math.sin(t * 4)) ** 4 * 0.06);
      arms.forEach((a, i) => void (a.rotation.z = (i ? 1 : -1) * (0.15 + Math.sin(t * 6) * 0.25)));
    };
  },
};

/** A movie poster in a golden frame that stands on its own two feet. */
function framed(k: Kit, id: string, ctx: ModelContext) {
  const movie = movieById(id)!;
  const f = k.part([0, 0.1, 0]);
  const [W, H] = [0.8, 1];
  f.soft(W + 0.14, H + 0.14, 0.07, 0.025, BRAND.gold, [0, H / 2 + 0.07, 0], { f: 'metal' });
  f.box(W + 0.03, H + 0.03, 0.02, '#111111', [0, H / 2 + 0.07, 0.028]);
  f.print(W, H, (c, w, h) => c.drawImage(ctx.poster ?? drawMovie(movie, {}), 0, 0, w, h), [0, H / 2 + 0.07, 0.042]);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * 4;
    const t = a % 1;
    const [x, y] = a < 1 ? [t - 0.5, 1] : a < 2 ? [0.5, 1 - t] : a < 3 ? [0.5 - t, 0] : [-0.5, t];
    f.ball(0.022, ['#ffd76a', '#fff4d6'][i % 2]!, [x * (W + 0.1), 0.02 + y * (H + 0.1), 0.045], { f: 'glow' });
  }
  for (const s of [-1, 1]) {
    k.cyl(0.028, 0.028, 0.14, '#2a140c', [s * 0.2, 0.08, 0]);
    k.ball(0.075, '#b3202c', [s * 0.2, 0.035, 0.03], { s: [0.9, 0.6, 1.5], f: 'gloss' });
  }
  santaHat(f, [-0.4, H + 0.1, 0.01], 0.13);
  return (t: number) => {
    f.group.rotation.z = Math.sin(t * 2.2) * 0.035;
    f.group.position.y = 0.1 + Math.abs(Math.sin(t * 2.2)) * 0.015;
  };
}

const movieOf = (id: string) => (id.startsWith('movie-') ? id.slice(6) : '');

export const hasModel = (id: string) => id in SCULPTORS || !!movieById(movieOf(id));

export function sculpt(id: string, ctx: ModelContext): Model {
  const kit = new Kit();
  const movie = movieOf(id);
  const tick = (movie ? framed(kit, movie, ctx) : SCULPTORS[id]!(kit, ctx)) ?? undefined;
  return { root: kit.done(), tick };
}
