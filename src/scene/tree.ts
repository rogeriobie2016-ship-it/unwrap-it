// The Christmas tree, what is under it, and the trail of sparks that makes it grow.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BRAND, wavyStar } from '../brand';
import { Glow } from './Glow';
import { Kit, type V3 } from './kit';
import type { Shape } from './Package';
import { pine, seeded } from './paint';
import type { Paper } from './wrap';

/** Where the trunk stands, in room coordinates. */
export const TREE = new THREE.Vector3(0, 0, -2.2);
const TOP = 2.02;

const radius = (v: number) => 0.8 * (1 - v) ** 0.92 + 0.05;
const height = (v: number) => 0.34 + v * 1.56;

export interface Spot {
  shape: Shape;
  paper: Paper;
  /** x, height above the floor (0 rests on it), z */
  at: V3;
  r?: V3;
}
export const SPOTS: Spot[] = [
  { shape: 'giant', paper: 'tartan', at: [-0.72, 0, -1.92], r: [0, 0.35, 0] },
  { shape: 'guitar', paper: 'stripes', at: [0.92, 0, -2.02], r: [-0.14, -0.3, -0.16] },
  { shape: 'tall', paper: 'night', at: [-0.34, 0, -1.66], r: [0, -0.2, 0] },
  { shape: 'cube', paper: 'scout', at: [0.03, 0, -1.52], r: [0, 0.3, 0] },
  { shape: 'cat', paper: 'kraft', at: [0.62, 0, -1.58], r: [0, -0.35, 0] },
  { shape: 'duck', paper: 'forest', at: [-0.66, 0, -1.4], r: [0, 0.6, 0] },
  { shape: 'ball', paper: 'snow', at: [0.33, 0, -1.42] },
  { shape: 'broom', paper: 'berry', at: [1.16, 0, -1.8], r: [-0.1, -0.2, -0.2] },
  { shape: 'cactus', paper: 'stripes', at: [-1.0, 0, -1.6], r: [0, 0.4, 0] },
  { shape: 'tiny', paper: 'berry', at: [-0.2, 0, -1.28], r: [0, 0.5, 0] },
  { shape: 'bone', paper: 'night', at: [0.94, 0, -1.5], r: [0, -0.5, 0] },
  { shape: 'flat', paper: 'kraft', at: [0.5, 0.0, -1.98], r: [0, -0.15, 0] },
  { shape: 'sock', paper: 'tartan', at: [-0.4, 0.98, -1.66], r: [0, 0.15, 0.08] },
  { shape: 'star', paper: 'scout', at: [0.28, 1.18, -1.72], r: [0.1, -0.1, 0.2] },
  { shape: 'umbrella', paper: 'forest', at: [0.5, 0.72, -1.6], r: [0, 0, -0.35] },
  { shape: 'tube', paper: 'snow', at: [-0.94, 0, -2.2], r: [-0.12, 0.3, 0.2] },
];

/** The path of the sparks: past you, around the trunk and up to the star. */
const PATH = new THREE.CatmullRomCurve3(
  ([[0.55, 1.3, -0.3], [-0.2, 1.05, -0.75], [-0.75, 0.42, -1.3], [-0.1, 0.1, -1.5], [0.8, 0.16, -1.95], [0.35, 0.35, -2.85], [-0.75, 0.55, -2.4], [-0.35, 0.85, -1.6], [0.5, 1.15, -1.95], [0.1, 1.45, -2.6], [-0.35, 1.7, -2.15], [0, 2.1, -2.2]] as V3[]).map((p) => new THREE.Vector3(...p)),
);

export function buildTree() {
  const r = seeded(42);
  const group = new THREE.Group();
  group.position.copy(TREE);

  // ——— branches: bent cards of painted pine, one draw call ———
  const cards: THREE.BufferGeometry[] = [];
  const rings = 24;
  const warm = new THREE.Vector3(-0.75, -0.1, 0.65).normalize();
  const out = new THREE.Vector3();
  for (let i = 0; i < rings; i++) {
    const v = i / (rings - 1);
    const R = radius(v);
    const n = Math.round(7 + (1 - v) * 11);
    for (let j = 0; j < n; j++) {
      const a = ((j + (i % 2) / 2 + (r() - 0.5) * 0.5) / n) * Math.PI * 2;
      const len = R * (0.92 + r() * 0.22) + 0.07;
      const wide = 0.16 + R * 0.42;
      const g = new THREE.PlaneGeometry(wide, len, 2, 4).translate(0, len / 2, 0);
      const p = g.getAttribute('position');
      const color = new Float32Array(p.count * 3);
      const lift = 0.06 - (1 - v) * 0.26 - (i % 2) * 0.22 + (r() - 0.5) * 0.16;
      const tone = 0.82 + r() * 0.36;
      for (let q = 0; q < p.count; q++) {
        const u = p.getY(q) / len; // 0 at the trunk, 1 at the tip
        const x = p.getX(q);
        const along = u * len;
        // droops, then curls up at the tip, and folds a little along the middle
        const y = along * lift - u * u * len * 0.3 + Math.max(0, u - 0.72) * len * 0.5 - Math.abs(x) * 0.3;
        p.setXYZ(q, x, y, along);
        out.set(Math.sin(a), 0, Math.cos(a));
        const fire = Math.max(0, out.dot(warm));
        const light = (0.2 + u ** 1.4 * 0.95) * tone;
        color.set([light * (0.84 + fire * 0.75), light * (0.92 + fire * 0.18), light * (0.82 - fire * 0.22)], q * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(color, 3));
      g.deleteAttribute('normal');
      g.rotateZ((r() - 0.5) * 0.5).rotateY(a).translate(0, height(v), 0);
      cards.push(g);
    }
  }
  const needles = new THREE.Mesh(mergeGeometries(cards), new THREE.MeshBasicMaterial({ map: pine(), vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide }));
  cards.forEach((g) => g.dispose());
  group.add(needles);

  // ——— trunk, baubles and the star ———
  const k = new Kit();
  k.cyl(0.02, 0.07, 1.9, '#3f2716', [0, 0.95, 0]);
  for (let i = 0; i < 6; i++) {
    const v = i / 6;
    k.cone(radius(v) * 0.36, 0.5, '#123a22', [0, height(v) + 0.08, 0]);
  }
  k.cyl(0.17, 0.13, 0.22, '#8c5a32', [0, 0.11, 0]);
  for (const y of [0.05, 0.17]) k.ring(0.158 + (y - 0.05) * 0.1, 0.009, '#c6a32a', [0, y, 0], { r: [Math.PI / 2, 0, 0], f: 'metal' });
  const on = (v: number, a: number, push = 1): V3 => [Math.sin(a) * radius(v) * push, height(v) - radius(v) * 0.22, Math.cos(a) * radius(v) * push];
  const baubles = ['#a3202c', '#d9a93c', '#f0e4cf', BRAND.pink, '#a3202c', BRAND.blue, '#d9a93c'];
  for (let i = 0; i < 46; i++) {
    const v = ((i + 0.5) / 46) ** 1.25 * 0.95;
    const a = i * 2.399;
    const [x, y, z] = on(v, a, 1.02);
    const s = 0.044 - v * 0.016 + (i % 3) * 0.004;
    k.ball(s, baubles[i % baubles.length]!, [x, y - 0.05, z], { f: i % 4 === 2 ? 'matte' : 'metal' });
    k.cyl(0.009, 0.011, 0.014, '#d9a93c', [x, y - 0.05 + s, z], { f: 'metal' });
  }
  // candy canes
  for (let i = 0; i < 9; i++) {
    const [x, y, z] = on(0.1 + i * 0.085, i * 2.1 + 0.6, 1.05);
    const a = i * 2.1 + 0.6;
    for (let s = 0; s < 6; s++) k.cyl(0.0085, 0.0085, 0.018, s % 2 ? '#b3202c' : '#fff4e4', [x, y - 0.03 - s * 0.0178, z]);
    k.ring(0.022, 0.0085, '#fff4e4', [x + Math.cos(a) * 0.022, y - 0.02, z - Math.sin(a) * 0.022], { r: [0, a, 0] }, Math.PI);
  }
  // gingerbread people
  for (let i = 0; i < 7; i++) {
    const a = i * 2.75 + 0.2;
    const [x, y, z] = on(0.06 + i * 0.12, a, 1.06);
    const o = { r: [0, a, 0] as V3 };
    const dx = (d: number, f = 0): V3 => [x + Math.cos(a) * d + Math.sin(a) * f, y - 0.06, z - Math.sin(a) * d + Math.cos(a) * f];
    k.ball(0.026, '#a86431', [x, y - 0.025, z], { ...o, s: [1, 1, 0.4] });
    k.ball(0.03, '#a86431', dx(0), { ...o, s: [0.9, 1.1, 0.35] });
    for (const s of [-1, 1]) {
      k.ball(0.014, '#a86431', dx(s * 0.034), { ...o, s: [1.5, 0.8, 0.7] });
      const foot = dx(s * 0.015);
      k.ball(0.015, '#a86431', [foot[0], foot[1] - 0.036, foot[2]], { ...o, s: [0.9, 1.4, 0.7] });
    }
    k.ball(0.005, '#fff4e4', dx(0, 0.012), { f: 'gloss' });
  }
  group.add(k.done());

  const topper = new Kit();
  const shape = new THREE.Shape(wavyStar(0.135, 96).map(([x, y]) => new THREE.Vector2(x, y)));
  shape.holes.push(new THREE.Path(wavyStar(0.098, 96).map(([x, y]) => new THREE.Vector2(x, y))));
  topper.shape(shape, 0.035, '#ffd76a', [0, 0, 0], { f: 'glow' });
  topper.cone(0.035, 0.12, '#c6a32a', [0, -0.15, 0], { f: 'metal' });
  const crown = topper.done();
  crown.position.set(0, TOP + 0.13, 0);
  group.add(crown);

  // ——— lights ———
  const N = 150;
  const lights = new Glow(N + 2, 0.55);
  const bulbs = ['#ffc566', '#ffd58a', '#ffb347', '#ffc566', '#ff9a5a'];
  for (let i = 0; i < N; i++) {
    const v = (i / N) ** 1.15 * 0.97;
    const a = i * 0.78 + Math.sin(i) * 0.1;
    const [x, y, z] = on(v, a, 0.98 + (i % 3) * 0.04);
    lights.set(i, [x, y + 0.01, z], bulbs[i % bulbs.length]!, 0.085 + (i % 4) * 0.014);
  }
  lights.set(N, [0, TOP + 0.13, 0.03], '#8a5f1c', 0.95);
  lights.set(N + 1, [0, 1.0, 0.25], '#20140a', 2.1);
  lights.upload();
  group.add(lights.points);

  // ——— soft shadow on the floor ———
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = S;
  const c = canvas.getContext('2d')!;
  const g = c.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  g.addColorStop(0, 'rgba(20,8,4,0.75)');
  g.addColorStop(0.55, 'rgba(20,8,4,0.42)');
  g.addColorStop(1, 'rgba(20,8,4,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, S, S);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 2.1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false }),
  );
  shadow.position.set(0, 0.014, 0.35);
  shadow.renderOrder = -2;
  group.add(shadow);

  // ——— the trail ———
  const M = 110;
  const trail = new Glow(M, 0.5);
  trail.points.visible = false;
  const reach = 0.44; // only the part before the trunk stays on the floor
  for (let i = 0; i < M; i++) {
    const p = PATH.getPoint((i / M) * reach);
    trail.set(i, [p.x + (r() - 0.5) * 0.12, 0.03 + r() * 0.05, p.z + (r() - 0.5) * 0.12], '#000000', 0.06 + r() * 0.05);
  }
  const gold = new THREE.Color('#ffc055');
  const calmTint = lights.tint.slice(0, N * 3);
  const rgb = new THREE.Color();

  let grown = 1;
  let target = 1;
  let speed = 0;
  return {
    group,
    trail: trail.points,
    path: PATH,
    star: new THREE.Vector3(TREE.x, TOP + 0.13, TREE.z),
    /** 0 is bare floor, 1 is the whole tree. */
    grow(to: 0 | 1, now = false) {
      target = to;
      if (now) {
        grown = to;
        speed = 0;
      }
    },
    /** How far the sparks got (0 to 1), and how bright what they left behind still is. */
    light(progress: number, fade: number) {
      trail.points.visible = fade > 0.01;
      if (!trail.points.visible) return;
      for (let i = 0; i < M; i++) {
        const lit = (i / M) * reach < progress ? fade : 0;
        trail.tint.set([gold.r * lit, gold.g * lit, gold.b * lit], i * 3);
      }
      trail.upload();
    },
    /** A push: the whole tree squashes and springs back. */
    shove(v: number) {
      speed += v;
    },
    /** The fairy lights after a sip of potion. 0 is back to normal. */
    rainbow(k: number, t: number) {
      for (let i = 0; i < N; i++) {
        rgb.setHSL((i * 0.061 + t * 0.35) % 1, 1, 0.55);
        for (const [j, v] of [rgb.r, rgb.g, rgb.b].entries()) lights.tint[i * 3 + j] = calmTint[i * 3 + j]! * (1 - k) + v * k;
      }
      lights.upload();
    },
    update(t: number, dt: number) {
      const n = Math.max(1, Math.ceil(dt / 0.01));
      for (let i = 0; i < n; i++) {
        speed += ((target - grown) * 42 - speed * 6.4) * (dt / n);
        grown += speed * (dt / n);
      }
      const g = Math.max(0.0001, grown);
      group.visible = g > 0.01;
      group.scale.set(g * (1 + (1 - Math.min(1, g)) * 0.15), g, g * (1 + (1 - Math.min(1, g)) * 0.15));
      crown.rotation.y = t * 0.5;
    },
  };
}
