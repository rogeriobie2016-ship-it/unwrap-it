// The cabin: logs, a stone fireplace, floating candles and snow at the window. It is the backdrop on
// phones and computers and the whole room in VR. In passthrough the walls go away and only the furniture
// stays: a fireplace, a window to somewhere snowy and an armchair, standing in your own living room.
//
// The light is baked into the vertices when the page loads, so a headset draws a candlelit room for the
// price of an unlit one.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Glow, LIGHT, view } from './Glow';
import { projectUV, rug, seeded, stone, wood } from './paint';

const W = 5.6;
const H = 2.9;
const BACK = -3.5;
const FRONT = 2.2;
const D = FRONT - BACK;
const HEARTH = { x: -1.62, w: 1.25, d: 0.5, gapW: 0.72, gapH: 0.66 };
const WIN = { x: 1.6, y: 1.55, w: 0.95, h: 1.05 };

export type V3 = [number, number, number];
type Skin = 'plain' | 'wood' | 'stone';
interface Lamp {
  p: V3;
  c: V3;
  reach: number;
}

const CANDLES: V3[] = [
  [-0.95, 2.2, -2.5], [-2.0, 2.35, -1.6], [0.98, 2.28, -2.6], [1.9, 2.4, -1.5], [-1.25, 2.5, -0.6],
  [1.15, 2.45, -0.5], [2.15, 2.1, -2.6], [-2.2, 2.05, -0.4], [0.1, 2.62, 0.5], [-1.1, 2.3, 1.3], [1.4, 2.35, 1.4],
];
const LAMPS: Lamp[] = [
  { p: [HEARTH.x, 0.42, BACK + HEARTH.d + 0.35], c: [3.5, 1.42, 0.42], reach: 1.15 },
  { p: [0, 1.05, -1.75], c: [0.9, 0.56, 0.24], reach: 1.2 },
  { p: [WIN.x, WIN.y, BACK + 0.55], c: [0.16, 0.26, 0.62], reach: 0.9 },
  ...CANDLES.map((p): Lamp => ({ p, c: [0.4, 0.22, 0.08], reach: 0.65 })),
];

/** How much light reaches a point of the room. */
function light(p: THREE.Vector3, n: THREE.Vector3): V3 {
  const out: V3 = [0.15 + n.y * 0.02, 0.1 + n.y * 0.015, 0.1 + n.y * 0.01];
  const to = new THREE.Vector3();
  for (const l of LAMPS) {
    to.set(...l.p).sub(p);
    const d = to.length();
    const facing = Math.max(0, (to.dot(n) / (d || 1)) * 0.8 + 0.2);
    const k = facing / (1 + (d / l.reach) ** 2);
    for (let i = 0; i < 3; i++) out[i]! += l.c[i]! * k;
  }
  // corners stay dark
  const gaps = [p.y, H - p.y, p.x + W / 2, W / 2 - p.x, p.z - BACK, FRONT - p.z].map((g) => Math.max(0, g)).sort((a, b) => a - b);
  const corner = 0.42 + 0.58 * Math.min(1, gaps[1]! / 0.45);
  return out.map((v) => v * corner) as V3;
}

class Carpenter {
  private bins = new Map<Skin, THREE.BufferGeometry[]>();

  add(geo: THREE.BufferGeometry, color: string, p: V3 = [0, 0, 0], o: { r?: V3; skin?: Skin; grain?: 'x' | 'y' | 'z'; tile?: number; lit?: number } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const skin = o.skin ?? 'plain';
    const tile = o.tile ?? (skin === 'stone' ? 1.5 : 1.1);
    if (skin !== 'plain') projectUV(g, tile, skin === 'wood' ? (o.grain ?? 'x') : null);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.r ?? [0, 0, 0]))), new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(m);
    if (skin === 'plain') g.deleteAttribute('uv');
    else {
      // every plank starts somewhere else in the texture
      const uv = g.getAttribute('uv') as THREE.BufferAttribute;
      const [du, dv] = [(p[0] * 3.7 + p[1] * 1.3 + p[2] * 2.1) % 1, (p[0] * 1.9 + p[1] * 4.1 + p[2]) % 1];
      if (skin === 'wood') for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + du, uv.getY(i) + dv);
    }
    const c = new THREE.Color(color);
    const pos = g.getAttribute('position');
    const nor = g.getAttribute('normal');
    const colors = new Float32Array(pos.count * 3);
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      const l = o.lit !== undefined ? ([o.lit, o.lit, o.lit] as V3) : light(a.fromBufferAttribute(pos, i), b.fromBufferAttribute(nor, i).normalize());
      colors.set([c.r * l[0], c.g * l[1], c.b * l[2]], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    if (!this.bins.has(skin)) this.bins.set(skin, []);
    this.bins.get(skin)!.push(g);
  }

  /** A box cut in small pieces, so the baked light has somewhere to land. */
  box(w: number, h: number, d: number, color: string, p: V3, o: Parameters<Carpenter['add']>[3] = {}, step = 0.16) {
    const n = (v: number) => Math.max(1, Math.min(36, Math.round(v / step)));
    this.add(new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d)), color, p, o);
  }
  soft(w: number, h: number, d: number, r: number, color: string, p: V3, o: Parameters<Carpenter['add']>[3] = {}) {
    this.add(new RoundedBoxGeometry(w, h, d, 4, r), color, p, o);
  }
  cyl(top: number, bottom: number, h: number, color: string, p: V3, o: Parameters<Carpenter['add']>[3] = {}, sides = 18) {
    this.add(new THREE.CylinderGeometry(top, bottom, h, sides, Math.max(1, Math.round(h / 0.14))), color, p, o);
  }
  ball(r: number, color: string, p: V3, s: V3 = [1, 1, 1], o: Parameters<Carpenter['add']>[3] = {}) {
    this.add(new THREE.SphereGeometry(r, 18, 12).scale(...s), color, p, o);
  }

  done(maps: Record<Exclude<Skin, 'plain'>, THREE.Texture>) {
    const group = new THREE.Group();
    const mats: THREE.MeshBasicMaterial[] = [];
    for (const [skin, geos] of this.bins) {
      const mat = new THREE.MeshBasicMaterial({ vertexColors: true, map: skin === 'plain' ? null : maps[skin] });
      mats.push(mat);
      group.add(new THREE.Mesh(mergeGeometries(geos), mat));
      geos.forEach((g) => g.dispose());
    }
    return { group, mats };
  }
}

/** Half a log, round side toward the room. */
function halfLog(len: number, r: number) {
  return new THREE.CylinderGeometry(r, r, len, 9, Math.round(len / 0.16), true, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2);
}

export function buildRoom() {
  let back: Carpenter;
  const maps = { wood: wood(), stone: stone() };
  const mats: THREE.MeshBasicMaterial[] = [];
  const group = new THREE.Group();
  const walls = new Carpenter();
  const furniture = new Carpenter();
  let k = walls;
  /** A piece that can move on its own, around its pivot. */
  const loose = (pivot: V3, build: (k: Carpenter) => void) => {
    const c = new Carpenter();
    build(c);
    const made = c.done(maps);
    mats.push(...made.mats);
    made.group.position.set(-pivot[0], -pivot[1], -pivot[2]);
    const holder = new THREE.Group();
    holder.position.set(...pivot);
    holder.add(made.group);
    group.add(holder);
    return holder;
  };
  const r = seeded(5);
  const zMid = (BACK + FRONT) / 2;
  const browns = ['#8a5532', '#7c4a2b', '#94603a', '#835030'];

  // floorboards
  const boards = 17;
  for (let i = 0; i < boards; i++) {
    const w = W / boards;
    k.box(w - 0.008, 0.04, D, ['#7a4828', '#875231', '#6c3f23', '#80492a'][i % 4]!, [-W / 2 + (i + 0.5) * w, -0.02, zMid], { skin: 'wood', grain: 'z' });
  }
  // log walls, with a hole for the window
  const LOG = 0.125;
  const front: [number, string][] = [];
  const rows = Math.ceil(H / (LOG * 1.86));
  for (let i = 0; i < rows; i++) {
    const y = LOG * 0.9 + i * LOG * 1.86;
    const tone = () => browns[Math.floor(r() * 4)]!;
    const behindWindow = Math.abs(y - WIN.y) < WIN.h / 2 + LOG * 0.4;
    if (behindWindow) {
      const left = WIN.x - WIN.w / 2 + W / 2;
      const right = W / 2 - WIN.x - WIN.w / 2;
      k.add(halfLog(left, LOG), tone(), [-W / 2 + left / 2, y, BACK], { skin: 'wood' });
      k.add(halfLog(right, LOG), tone(), [W / 2 - right / 2, y, BACK], { skin: 'wood' });
    } else k.add(halfLog(W, LOG), tone(), [0, y, BACK], { skin: 'wood' });
    for (const s of [-1, 1]) k.add(halfLog(D, LOG).rotateY((-s * Math.PI) / 2), tone(), [(s * W) / 2, y, zMid], { skin: 'wood', grain: 'z' });
    front.push([y, tone()]);
  }
  // ceiling and beams
  for (let i = 0; i < 14; i++) k.add(new THREE.PlaneGeometry(W, D / 14 - 0.01, 20, 2).rotateX(Math.PI / 2), '#5b3620', [0, H, BACK + (i + 0.5) * (D / 14)], { skin: 'wood' });
  for (let i = 0; i < 5; i++) k.box(W, 0.17, 0.15, '#4a2a18', [0, H - 0.085, BACK + 0.7 + i * 1.1], { skin: 'wood' });

  // ——— fireplace ———
  k = furniture;
  const F = HEARTH;
  const face = BACK + F.d;
  const side = (F.w - F.gapW) / 2;
  for (const s of [-1, 1]) k.box(side, F.gapH, F.d, '#b3a595', [F.x + s * (F.gapW + side) * 0.5, F.gapH / 2, BACK + F.d / 2], { skin: 'stone' }, 0.1);
  k.box(F.w, 0.5, F.d, '#b3a595', [F.x, F.gapH + 0.25, BACK + F.d / 2], { skin: 'stone' }, 0.1);
  k.box(F.w * 0.82, H - F.gapH - 0.5, F.d * 0.8, '#a89a8a', [F.x, (H + F.gapH + 0.5) / 2, BACK + F.d * 0.4], { skin: 'stone' });
  k.box(F.w + 0.24, 0.08, 0.42, '#9a8c7d', [F.x, 0.04, face + 0.18], { skin: 'stone' }, 0.08);
  // sooty inside, glowing near the embers
  k.box(F.gapW, F.gapH, 0.02, '#5a2410', [F.x, F.gapH / 2, BACK + 0.14], { lit: 0.5 });
  k.box(F.w + 0.2, 0.1, F.d + 0.17, '#6b3d20', [F.x, F.gapH + 0.54, BACK + F.d / 2 + 0.05], { skin: 'wood' }, 0.08);
  for (const [x, y, z, rot] of [[-0.12, 0.13, 0.3, 0.25], [0.13, 0.13, 0.34, -0.3], [0, 0.22, 0.31, 0.06]] as const)
    k.add(new THREE.CylinderGeometry(0.05, 0.055, 0.46, 10).rotateZ(Math.PI / 2).rotateY(rot), '#4b2a17', [F.x + x, y, BACK + z], { lit: 0.9 });
  for (let i = 0; i < 26; i++) k.ball(0.018 + r() * 0.02, r() < 0.5 ? '#ff7a1f' : '#ffb13d', [F.x + (r() - 0.5) * 0.5, 0.09 + r() * 0.02, BACK + 0.24 + r() * 0.2], [1.3, 0.7, 1], { lit: 1.1 });
  // stockings
  const socks = ['#a3202c', '#1f5a41', '#b98a35'].map((c, i) => {
    const x = F.x - 0.36 + i * 0.36;
    const top = F.gapH + 0.47;
    const z = face + 0.115;
    return loose([x, top, z], (k) => {
      k.soft(0.12, 0.23, 0.05, 0.024, c, [x, top - 0.14, z]);
      k.soft(0.18, 0.1, 0.055, 0.026, c, [x + 0.032, top - 0.265, z]);
      k.soft(0.14, 0.065, 0.062, 0.028, '#f1e6d2', [x, top - 0.035, z]);
    });
  });
  // what wizards keep on a mantel
  const shelfY = F.gapH + 0.59;
  for (const [x, h] of [[-0.6, 0.17], [-0.5, 0.11], [0.58, 0.2]] as const) {
    k.cyl(0.022, 0.024, h, '#f3e4c4', [F.x + x, shelfY + h / 2, face - 0.02]);
    k.cyl(0.045, 0.05, 0.014, '#b98a35', [F.x + x, shelfY + 0.007, face - 0.02]);
  }
  k.cyl(0.1, 0.1, 0.05, '#b98a35', [F.x, shelfY + 0.12, face - 0.06], { r: [Math.PI / 2, 0, 0] }, 28);
  k.cyl(0.085, 0.085, 0.056, '#f4ead2', [F.x, shelfY + 0.12, face - 0.06], { r: [Math.PI / 2, 0, 0] }, 28);
  const hands = loose([F.x, shelfY + 0.12, face - 0.03], (k) => {
    k.box(0.008, 0.065, 0.006, '#2a140c', [F.x, shelfY + 0.145, face - 0.03]);
    k.box(0.045, 0.008, 0.006, '#2a140c', [F.x + 0.018, shelfY + 0.12, face - 0.03]);
  });
  k.box(0.15, 0.04, 0.09, '#6b3d20', [F.x, shelfY + 0.015, face - 0.06]);
  for (const [x, c, g] of [[0.26, '#3f8f6b', 0.05], [0.37, '#8a3fa8', 0.038]] as const) {
    k.ball(g, c, [F.x + x, shelfY + g, face - 0.05]);
    k.cyl(0.014, 0.016, 0.06, c, [F.x + x, shelfY + g * 2 + 0.015, face - 0.05]);
    k.cyl(0.017, 0.015, 0.02, '#8a6238', [F.x + x, shelfY + g * 2 + 0.05, face - 0.05]);
  }
  // an owl, waiting for the post
  const owl: V3 = [F.x - 0.28, shelfY, face - 0.05];
  k.ball(0.062, '#e9dcc6', [owl[0], owl[1] + 0.075, owl[2]], [1, 1.25, 0.95]);
  for (const s of [-1, 1]) k.ball(0.035, '#cdb894', [owl[0] + s * 0.055, owl[1] + 0.075, owl[2]], [0.5, 1.4, 0.9]);
  const owlHead = loose([owl[0], owl[1] + 0.15, owl[2]], (k) => {
    k.ball(0.052, '#f4ead8', [owl[0], owl[1] + 0.165, owl[2]], [1.1, 0.95, 1]);
    for (const s of [-1, 1]) {
      k.ball(0.017, '#f2b233', [owl[0] + s * 0.021, owl[1] + 0.17, owl[2] + 0.045]);
      k.ball(0.009, '#1c0f0a', [owl[0] + s * 0.021, owl[1] + 0.17, owl[2] + 0.06]);
    }
    k.add(new THREE.ConeGeometry(0.009, 0.022, 8).rotateX(Math.PI / 1.5), '#c9872c', [owl[0], owl[1] + 0.155, owl[2] + 0.06]);
  });

  // ——— window ———
  const wz = BACK + 0.08;
  for (const s of [-1, 1]) {
    k.box(0.09, WIN.h + 0.16, 0.16, '#6b3d20', [WIN.x + s * (WIN.w / 2 + 0.02), WIN.y, wz], { skin: 'wood', grain: 'y' });
    k.box(WIN.w + 0.2, 0.09, s < 0 ? 0.3 : 0.16, '#6b3d20', [WIN.x, WIN.y + s * (WIN.h / 2 + 0.03), wz + (s < 0 ? 0.06 : 0)], { skin: 'wood' });
  }
  // two sashes that swing into the room
  const sashes = [-1, 1].map((s) =>
    loose([WIN.x + (s * WIN.w) / 2, WIN.y, wz - 0.03], (k) => {
      const half = WIN.w / 2;
      const x = WIN.x + (s * half) / 2;
      for (const e of [-1, 1]) k.box(0.028, WIN.h, 0.035, '#5b3219', [x + (e * (half - 0.028)) / 2, WIN.y, wz - 0.03], { skin: 'wood', grain: 'y' });
      for (const y of [-0.5, -0.17, 0.18, 0.5]) k.box(half, 0.028, 0.035, '#5b3219', [x, WIN.y + y, wz - 0.03], { skin: 'wood' });
    }),
  );
  for (let i = 0; i < 8; i++) k.ball(0.055 + r() * 0.03, '#dfe8ff', [WIN.x - 0.42 + i * 0.12, WIN.y - WIN.h / 2 + 0.03, wz - 0.07], [1.4, 0.55 + r() * 0.3, 0.6], { lit: 0.55 });
  k.add(new THREE.PlaneGeometry(2.6, 2.4), '#16224a', [WIN.x, WIN.y, BACK - 0.95], { lit: 0.8 });
  k.ball(0.13, '#fff4cf', [WIN.x + 0.22, WIN.y + 0.3, BACK - 0.85], [1, 1, 0.1], { lit: 1 });
  k.ball(0.8, '#8fa4dc', [WIN.x - 0.4, WIN.y - 1.12, BACK - 0.8], [1.4, 0.75, 0.1], { lit: 0.55 });
  k.ball(0.7, '#b7c6f0', [WIN.x + 0.5, WIN.y - 1.08, BACK - 0.72], [1.4, 0.75, 0.1], { lit: 0.55 });
  for (const [x, h] of [[-0.36, 0.5], [-0.12, 0.34], [0.4, 0.42]] as const)
    for (const t of [0, 1, 2]) k.add(new THREE.ConeGeometry(h * (0.34 - t * 0.08), h * 0.5, 10).scale(1, 1, 0.2), '#20345c', [WIN.x + x, WIN.y - 0.45 + h * (0.25 + t * 0.26), BACK - 0.66], { lit: 0.8 });
  // curtains
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) k.cyl(0.032, 0.045, WIN.h + 0.35, i % 2 ? '#7c1c28' : '#92242f', [WIN.x + s * (WIN.w / 2 + 0.08 + i * 0.05), WIN.y - 0.02, wz + 0.1], {}, 8);
  k.cyl(0.015, 0.015, WIN.w + 0.75, '#b98a35', [WIN.x, WIN.y + WIN.h / 2 + 0.17, wz + 0.1], { r: [0, 0, Math.PI / 2] }, 8);

  // ——— bookcase on the left wall ———
  k = walls;
  const bx = -W / 2 + 0.3;
  for (const z of [-1.55, -0.35]) k.box(0.3, 2.05, 0.05, '#5b3219', [bx, 1.02, z], { skin: 'wood', grain: 'y' });
  const spines = ['#7c1c28', '#1f4a3d', '#26365f', '#8a5a24', '#4d2352', '#a8742c', '#37241b'];
  for (let shelf = 0; shelf < 5; shelf++) {
    const y = 0.12 + shelf * 0.46;
    k.box(0.3, 0.04, 1.2, '#5b3219', [bx, y, -0.95], { skin: 'wood', grain: 'z' });
    if (shelf === 4) continue;
    let z = -1.5;
    while (z < -0.46) {
      const w = 0.03 + r() * 0.035;
      const h = 0.22 + r() * 0.15;
      if (r() < 0.1) {
        k.ball(0.05, ['#3f8f6b', '#c46a2b', '#5b6fd0'][Math.floor(r() * 3)]!, [bx + 0.02, y + 0.07, z + 0.06]);
        k.cyl(0.014, 0.018, 0.07, '#d9cdb0', [bx + 0.02, y + 0.14, z + 0.06]);
        z += 0.13;
        continue;
      }
      const lean = r() < 0.12 ? 0.16 : 0;
      k.box(0.19, h, w, spines[Math.floor(r() * 7)]!, [bx + 0.02, y + 0.02 + h / 2, z + w / 2], { r: [lean, 0, 0] });
      k.box(0.002, h * 0.05, w * 0.9, '#d8ae5a', [bx + 0.117, y + 0.02 + h * 0.8, z + w / 2], { r: [lean, 0, 0] });
      z += w + 0.004 + lean * 0.4;
    }
  }

  // ——— armchair by the window, turned to the fire ———
  const chair: V3 = [1.72, 0, -1.55];
  const turn = -0.95;
  const at = (x: number, y: number, z: number): V3 => [chair[0] + x * Math.cos(turn) + z * Math.sin(turn), y, chair[2] - x * Math.sin(turn) + z * Math.cos(turn)];
  const rt: V3 = [0, turn, 0];
  const leather = '#8c2a2a';
  const seat = loose(chair, (k) => {
    k.soft(0.72, 0.28, 0.66, 0.07, leather, at(0, 0.28, 0), { r: rt });
    k.soft(0.54, 0.14, 0.56, 0.06, '#a03232', at(0, 0.46, 0.05), { r: rt });
    k.soft(0.72, 0.86, 0.17, 0.08, leather, at(0, 0.76, -0.3), { r: rt });
    for (const s of [-1, 1]) {
      k.soft(0.15, 0.42, 0.66, 0.07, leather, at(s * 0.34, 0.46, 0.02), { r: rt });
      k.soft(0.13, 0.44, 0.24, 0.06, leather, at(s * 0.31, 0.95, -0.22), { r: rt });
      for (const z of [-0.26, 0.26]) k.cyl(0.028, 0.02, 0.14, '#3b2014', at(s * 0.3, 0.07, z));
    }
    for (let i = 0; i < 9; i++) k.ball(0.013, '#5e1717', at(-0.2 + (i % 3) * 0.2, 0.72 + Math.floor(i / 3) * 0.16, -0.21));
    k.soft(0.36, 0.34, 0.11, 0.055, '#c99a4b', at(0.06, 0.68, -0.13), { r: [-0.25, turn, 0.2] });
    k.soft(0.17, 0.02, 0.6, 0.008, '#2f5d4a', at(-0.35, 0.675, 0.03), { r: rt });
  });

  // a trunk, a stack of books, a cauldron
  k.soft(0.78, 0.36, 0.44, 0.03, '#5e3820', [2.2, 0.2, -0.35], { r: [0, -1.3, 0], skin: 'wood' });
  k.soft(0.8, 0.14, 0.46, 0.06, '#6b4226', [2.2, 0.43, -0.35], { r: [0, -1.3, 0], skin: 'wood' });
  for (const z of [-0.58, -0.12]) k.box(0.48, 0.42, 0.04, '#b98a35', [2.2, 0.26, z], { r: [0, 0.27, 0] });
  for (const [i, c] of ['#26365f', '#7c1c28', '#1f4a3d', '#a8742c'].entries()) k.soft(0.3 - i * 0.02, 0.055, 0.22, 0.01, c, [-0.98 - (i % 2) * 0.02, 0.03 + i * 0.057, -2.98], { r: [0, i * 0.35, 0] });
  k = furniture;
  k.ball(0.17, '#2b2624', [-2.45, 0.2, -2.72], [1, 0.85, 1]);
  k.cyl(0.16, 0.15, 0.05, '#3a3330', [-2.45, 0.33, -2.72]);
  k.cyl(0.135, 0.135, 0.01, '#57c26c', [-2.45, 0.352, -2.72], { lit: 0.9 });
  // a broom by the chimney
  const broom = loose([-0.8, 0.55, BACK + 0.32], (k) => {
    k.cyl(0.014, 0.014, 1.25, '#9c6a3a', [-0.82, 0.88, BACK + 0.28], { r: [-0.12, 0, 0.08] }, 8);
    k.add(new THREE.ConeGeometry(0.085, 0.38, 12, 3), '#c9984a', [-0.77, 0.2, BACK + 0.36], { r: [-0.12, 0, 0.08] });
  });

  // the door, behind you in VR, with a wreath. On a screen the camera stands right there, so it is a separate piece.
  {
  const k = new Carpenter();
  for (const [y, tone] of front) k.add(halfLog(W, LOG).rotateY(Math.PI), tone, [0, y, FRONT], { skin: 'wood' });
  k.box(0.95, 2.0, 0.08, '#6b3d20', [0.2, 1.0, FRONT - 0.14], { skin: 'wood', grain: 'y' });
  for (const s of [-1, 1]) k.box(0.1, 2.1, 0.12, '#4a2a18', [0.2 + s * 0.52, 1.05, FRONT - 0.14], { skin: 'wood', grain: 'y' });
  k.box(1.14, 0.1, 0.12, '#4a2a18', [0.2, 2.1, FRONT - 0.14], { skin: 'wood' });
  k.ball(0.035, '#d8ae5a', [-0.16, 0.98, FRONT - 0.21]);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    k.ball(0.05 + r() * 0.02, i % 2 ? '#1f5a41' : '#2b7352', [0.2 + Math.cos(a) * 0.2, 1.5 + Math.sin(a) * 0.2, FRONT - 0.2], [1, 1, 0.6]);
    if (i % 5 === 0) k.ball(0.022, '#c8322f', [0.2 + Math.cos(a) * 0.2, 1.5 + Math.sin(a) * 0.2, FRONT - 0.245]);
  }

  back = k;
  }

  // candles in the air
  for (const [x, y, z] of CANDLES) {
    k.cyl(0.018, 0.02, 0.17, '#f6e7c6', [x, y - 0.1, z], { lit: 0.8 }, 10);
    k.ball(0.019, '#ffe9b0', [x, y - 0.012, z], [1, 0.4, 1], { lit: 1 });
  }

  const shell = walls.done(maps);
  const things = furniture.done(maps);
  const door = back.done(maps);
  mats.push(...shell.mats, ...things.mats, ...door.mats);
  door.group.visible = false;
  group.add(shell.group, things.group, door.group);

  // in passthrough there is no wall around the window: this one is invisible, but still hides what is outside
  const hole = new THREE.Shape([[-2, -2], [2, -2], [2, 2], [-2, 2]].map(([x, y]) => new THREE.Vector2(x, y)));
  const [hw, hh] = [WIN.w / 2 + 0.04, WIN.h / 2 + 0.04];
  hole.holes.push(new THREE.Path([[-hw, -hh], [-hw, hh], [hw, hh], [hw, -hh]].map(([x, y]) => new THREE.Vector2(x, y))));
  const veil = new THREE.Mesh(new THREE.ShapeGeometry(hole), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }));
  veil.position.set(WIN.x, WIN.y, BACK + 0.02);
  veil.renderOrder = -10;
  veil.visible = false;
  group.add(veil);

  // the rug gets its own picture
  const carpet = new THREE.CircleGeometry(1.35, 48).rotateX(-Math.PI / 2);
  const shade = new Float32Array(carpet.getAttribute('position').count * 3).fill(0.62);
  carpet.setAttribute('color', new THREE.BufferAttribute(shade, 3));
  const carpetMat = new THREE.MeshBasicMaterial({ map: rug(), vertexColors: true, color: '#ffd9ae', alphaTest: 0.5 });
  const carpetMesh = new THREE.Mesh(carpet, carpetMat);
  carpetMesh.position.set(0, 0.008, -2.1);
  group.add(carpetMesh);

  // flames: candles everywhere
  const wicks: V3[] = [...CANDLES.map(([x, y, z]): V3 => [x, y + 0.02, z]), ...[[-0.6, 0.19], [-0.5, 0.13], [0.58, 0.22]].map(([x, h]): V3 => [F.x + x!, shelfY + h!, face - 0.02])];
  const flames = new Glow(wicks.length * 2, 0.16);
  wicks.forEach((p, i) => {
    flames.set(i * 2, p, '#ffb04a', 0.13);
    flames.set(i * 2 + 1, p, '#6b3a10', 0.5);
  });
  group.add(flames.points);

  const fire = buildFire();
  fire.mesh.position.set(F.x, 0.1, BACK + 0.33);
  group.add(fire.mesh);

  // snow falling outside
  const N = 110;
  const snow = new THREE.BufferGeometry();
  const xyz = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) xyz.set([WIN.x + (Math.random() - 0.5) * 1.7, WIN.y + (Math.random() - 0.5) * 1.8, BACK - 0.12 - Math.random() * 0.45], i * 3);
  snow.setAttribute('position', new THREE.BufferAttribute(xyz, 3));
  const flakes = new THREE.Points(snow, new THREE.PointsMaterial({ color: '#dfe8ff', size: 0.022, transparent: true, opacity: 0.9 }));
  flakes.frustumCulled = false;
  group.add(flakes);

  return {
    group,
    /** The door, only seen from inside a headset. */
    behind: door.group,
    /** Walls, floor, ceiling and books. Hidden in passthrough. */
    setWalls(on: boolean) {
      shell.group.visible = on;
      veil.visible = !on;
    },
    parts: { socks, hands, owlHead, sashes, seat, broom },
    spots: { fire: [F.x, 0.1, BACK + 0.33] as V3, mantel: [F.x, shelfY, face] as V3, window: [WIN.x, WIN.y, BACK] as V3, chair, chairTurn: turn, cauldron: [-2.45, 0.35, -2.72] as V3 },
    /** 1 turns the flames green, the way they do when somebody is about to arrive. */
    floo: fire.green,
    /** Where the fire is, for the sparks. */
    hearth: new THREE.Vector3(F.x, 0.35, face + 0.05),
    update(t: number, dt: number) {
      const flicker = 1 + Math.sin(t * 7.3) * 0.018 + Math.sin(t * 12.7 + 1) * 0.014 + Math.sin(t * 3.1) * 0.02;
      for (const m of mats) m.color.setRGB(flicker, flicker * 0.995, 1);
      for (let i = 0; i < N; i++) {
        xyz[i * 3 + 1]! -= dt * (0.1 + (i % 5) * 0.03);
        xyz[i * 3]! += Math.sin(t + i) * dt * 0.03;
        if (xyz[i * 3 + 1]! < WIN.y - 0.9) xyz[i * 3 + 1]! += 1.8;
      }
      snow.attributes.position!.needsUpdate = true;
    },
  };
}

/** Three crossed sheets of moving noise. */
function buildFire() {
  const green = { value: 0 };
  const sheets = [0, 0.9, -0.9].map((a, i) => new THREE.PlaneGeometry(0.62, 0.56).translate(0, 0.28, 0).rotateY(a).translate(0, 0, i * 0.02));
  const mesh = new THREE.Mesh(
    mergeGeometries(sheets),
    new THREE.ShaderMaterial({
      uniforms: { time: view.time, green },
      ...LIGHT,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform float time;
        uniform float green;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
        }
        void main() {
          vec2 p = vUv;
          float n = noise(vec2(p.x * 5.0, p.y * 3.4 - time * 2.1)) * 0.6 + noise(vec2(p.x * 11.0, p.y * 7.0 - time * 3.6)) * 0.4;
          float x = abs(p.x - 0.5 + (n - 0.5) * 0.22 * p.y) * 2.0;
          float body = 1.0 - smoothstep(0.1, 0.95, x + p.y * 0.72);
          float f = clamp(body * 1.7 - (1.0 - n) * (0.35 + p.y * 1.1), 0.0, 1.0) * smoothstep(0.0, 0.07, p.y);
          vec3 c = mix(vec3(0.85, 0.1, 0.01), vec3(1.0, 0.5, 0.08), smoothstep(0.1, 0.5, f));
          c = mix(c, vec3(1.0, 0.9, 0.55), smoothstep(0.5, 1.0, f));
          c = mix(c, vec3(c.b * 0.6 + 0.05, c.r, c.g * 0.45), green);
          gl_FragColor = vec4(c * f * 0.85, 1.0);
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  mesh.renderOrder = 2;
  return { mesh, green };
}
