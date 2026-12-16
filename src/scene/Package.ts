// Wrapped things of every shape. Boxes have a lid that flies off. Everything else is wrapped so tightly
// that you can tell exactly what it is, which is the joke: the shape is lying.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { V3 } from './kit';
import { RIBBON, sheetUV, WHITE, wrapMaterial, type Paper } from './wrap';

export type Shape =
  | 'cube' | 'tall' | 'giant' | 'tiny' | 'flat' | 'chest'
  | 'tube' | 'ball' | 'star' | 'guitar' | 'bone' | 'umbrella' | 'sock' | 'duck' | 'broom' | 'cat' | 'cactus' | 'sword';

/** What somebody would call it, looking at it under the tree. */
export const SHAPE_NAME: Record<Shape, string> = {
  cube: 'A perfectly normal box',
  tall: 'A suspiciously tall box',
  giant: 'An unreasonably big box',
  tiny: 'A box for an ant',
  flat: 'Something very flat',
  chest: 'A box that might bite',
  tube: 'Definitely not a poster',
  ball: 'Definitely not a ball',
  star: 'Definitely not a star',
  guitar: 'Definitely not a guitar',
  bone: 'Definitely not a bone',
  umbrella: 'Definitely not an umbrella',
  sock: 'Definitely not a sock',
  duck: 'Definitely not a duck',
  broom: 'Definitely not a flying broom',
  cat: 'Definitely not a cat',
  cactus: 'Definitely not a cactus',
  sword: 'Definitely not a lightsaber',
};

const BOXES: Partial<Record<Shape, V3>> = {
  cube: [0.25, 0.23, 0.25],
  tall: [0.18, 0.36, 0.18],
  giant: [0.44, 0.4, 0.42],
  tiny: [0.08, 0.075, 0.08],
  flat: [0.46, 0.09, 0.34],
  chest: [0.34, 0.2, 0.24],
};
export const SHAPES = Object.keys(SHAPE_NAME) as Shape[];

const PI = Math.PI;

class Wrapper {
  private paper: THREE.BufferGeometry[] = [];
  private ribbon: THREE.BufferGeometry[] = [];

  private put(list: THREE.BufferGeometry[], geo: THREE.BufferGeometry, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s)));
    list.push(g);
    return this;
  }
  add(g: THREE.BufferGeometry, p?: V3, r?: V3, s?: V3) {
    return this.put(this.paper, g, p, r, s);
  }
  ball(r: number, p?: V3, s?: V3) {
    return this.add(new THREE.SphereGeometry(r, 14, 10), p, [0, 0, 0], s);
  }
  rod(top: number, bottom: number, h: number, p?: V3, r?: V3) {
    return this.add(new THREE.CylinderGeometry(top, bottom, h, 12, Math.max(1, Math.round(h / 0.06))), p, r);
  }
  cut(points: [number, number][], depth: number, p?: V3, r?: V3) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), {
      depth,
      bevelSize: 0.012,
      bevelThickness: 0.012,
      bevelSegments: 2,
      curveSegments: 10,
    });
    g.translate(0, 0, -depth / 2);
    return this.add(g, p, r);
  }
  strap(g: THREE.BufferGeometry, p?: V3, r?: V3, s?: V3) {
    return this.put(this.ribbon, g, p, r, s);
  }
  band(r: number, p: V3, rot: V3 = [PI / 2, 0, 0], s?: V3) {
    return this.strap(new THREE.TorusGeometry(r, 0.0065, 6, 24).scale(1, 1, 2.2), p, rot, s);
  }
  bow([x, y, z]: V3, k: number, r: V3 = [0, 0, 0]) {
    const e = new THREE.Euler(...r);
    const at = (a: V3): V3 => new THREE.Vector3(...a).multiplyScalar(k).applyEuler(e).add(new THREE.Vector3(x, y, z)).toArray() as V3;
    for (const s of [-1, 1]) {
      for (const [size, lift] of [[1, 0], [0.7, 0.5]] as const) {
        const loop = new THREE.TorusGeometry(0.17 * size, 0.05, 6, 16).scale(1.15, 0.7, 1.9).rotateZ(s * (0.4 + lift * 0.7)).translate(s * 0.17 * size, 0.11 + lift * 0.13, 0).scale(k, k, k);
        this.strap(loop, [x, y, z], r);
      }
      this.strap(new THREE.BoxGeometry(0.11, 0.015, 0.4).rotateX(0.32).rotateY(s * 0.55).scale(k, k, k), at([s * 0.14, 0.03, 0.18]), r);
    }
    return this.strap(new THREE.SphereGeometry(0.085 * k, 10, 8), at([0, 0.1, 0]), r);
  }

  /** Merges everything. Loose paper gets crumpled into facets. */
  done(paper: Paper, crumple: number, span: number) {
    const parts: THREE.BufferGeometry[] = [];
    if (this.paper.length) {
      const g = mergeGeometries(this.paper);
      const p = g.getAttribute('position');
      if (crumple) {
        // neighbors share a position, so they move together and the paper never splits
        const n = (x: number, y: number, z: number, k: number) => {
          const s = Math.sin(Math.round(x * 900) * 12.9898 + Math.round(y * 900) * 78.233 + Math.round(z * 900) * 37.719 + k * 11.1) * 43758.5453;
          return (s - Math.floor(s) - 0.5) * crumple;
        };
        for (let i = 0; i < p.count; i++) {
          const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
          p.setXYZ(i, x + n(x, y, z, 1), y + n(x, y, z, 2), z + n(x, y, z, 3));
        }
        g.computeVertexNormals();
      }
      const n = g.getAttribute('normal');
      const uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i += 3) {
        // one projection per triangle, so no triangle is stretched across two of them
        const [a, b, c] = [0, 1, 2].map((k) => Math.abs([n.getX(i), n.getY(i), n.getZ(i)][k]!));
        for (let j = i; j < i + 3; j++) {
          const [x, y, z] = [p.getX(j), p.getY(j), p.getZ(j)];
          const [u, v] = a! >= b! && a! >= c! ? [z, y] : b! >= c! ? [x, z] : [x, y];
          uv.set(sheetUV(paper, u / span + 0.5, v / span + 0.5), j * 2);
        }
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
      parts.push(g);
    }
    if (this.ribbon.length) {
      const g = mergeGeometries(this.ribbon);
      const count = g.getAttribute('position').count;
      const color = new THREE.Color(RIBBON[paper]);
      const uv = new Float32Array(count * 2);
      const rgb = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        uv.set(WHITE, i * 2);
        rgb.set([color.r, color.g, color.b], i * 3);
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
      parts.push(g);
    }
    return mergeGeometries(parts);
  }
}

/** A box with one face missing (3 = bottom, 2 = top), so it is really hollow. */
function openBox(w: number, h: number, d: number, missing: 2 | 3) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  for (const name of ['position', 'normal'] as const) {
    const a = g.getAttribute(name) as THREE.BufferAttribute;
    const n = a.itemSize * 6;
    const kept = [0, 1, 2, 3, 4, 5].filter((f) => f !== missing).flatMap((f) => Array.from(a.array.slice(f * n, (f + 1) * n)));
    g.setAttribute(name, new THREE.Float32BufferAttribute(kept, a.itemSize));
  }
  g.deleteAttribute('uv');
  g.clearGroups();
  return g;
}

const ODD: Partial<Record<Shape, (k: Wrapper) => void>> = {
  tube: (k) => {
    k.rod(0.05, 0.05, 0.6);
    for (const s of [-1, 1]) {
      k.add(new THREE.ConeGeometry(0.06, 0.1, 12, 2, true), [0, s * 0.355, 0], [s > 0 ? PI : 0, 0, 0]);
      k.band(0.03, [0, s * 0.315, 0]);
    }
    k.bow([0, 0.02, 0.05], 0.2, [PI / 2, 0, 0]).band(0.053, [0, 0, 0]);
  },
  ball: (k) => {
    k.ball(0.15);
    k.add(new THREE.ConeGeometry(0.085, 0.13, 12, 2, true), [0, 0.215, 0], [PI, 0, 0]);
    k.band(0.034, [0, 0.163, 0]).bow([0, 0.16, 0.03], 0.22, [0.6, 0, 0]);
  },
  star: (k) => {
    k.cut(
      Array.from({ length: 10 }, (_, i) => {
        const a = (i / 5) * PI;
        const r = i % 2 ? 0.085 : 0.185;
        return [Math.sin(a) * r, Math.cos(a) * r];
      }),
      0.06,
    );
    k.bow([0, 0, 0.045], 0.24, [PI / 2, 0, 0]);
  },
  guitar: (k) => {
    const drum = (r: number, y: number) => k.add(new THREE.CylinderGeometry(r, r, 0.085, 20, 2).rotateX(PI / 2), [0, y, 0]);
    drum(0.17, -0.25);
    drum(0.128, -0.06);
    k.add(new THREE.BoxGeometry(0.11, 0.2, 0.08, 2, 3, 1), [0, -0.15, 0]);
    k.add(new THREE.BoxGeometry(0.05, 0.4, 0.035, 1, 6, 1), [0, 0.2, 0.012]);
    k.add(new THREE.BoxGeometry(0.085, 0.13, 0.035, 2, 2, 1), [0, 0.43, 0.005]);
    for (const s of [-1, 1]) for (const y of [0.4, 0.44, 0.48]) k.ball(0.014, [s * 0.053, y, 0.005]);
    k.bow([0, 0.03, 0.05], 0.3, [PI / 2, 0, 0]).band(0.04, [0, 0.07, 0.01]);
  },
  bone: (k) => {
    k.rod(0.04, 0.04, 0.28, [0, 0, 0], [0, 0, PI / 2]);
    for (const x of [-0.16, 0.16]) for (const y of [-0.045, 0.045]) k.ball(0.066, [x, y, 0]);
    k.band(0.044, [0, 0, 0], [0, PI / 2, 0]).bow([0, 0.035, 0], 0.24);
  },
  umbrella: (k) => {
    k.add(new THREE.ConeGeometry(0.075, 0.46, 14, 6), [0, 0.02, 0], [PI, 0, 0]);
    k.rod(0.013, 0.013, 0.14, [0, 0.3, 0]).rod(0.008, 0.004, 0.06, [0, -0.23, 0]);
    k.add(new THREE.TorusGeometry(0.05, 0.015, 8, 14, PI), [0.05, 0.365, 0]);
    k.band(0.045, [0, -0.02, 0]).bow([0, -0.02, 0.045], 0.2, [PI / 2, 0, 0]);
  },
  sock: (k) => {
    k.cut([[-0.075, 0.21], [-0.07, -0.02], [-0.085, -0.11], [-0.06, -0.185], [0, -0.205], [0.14, -0.2], [0.185, -0.165], [0.185, -0.12], [0.15, -0.085], [0.08, -0.06], [0.072, 0.21]], 0.075);
    k.add(new THREE.BoxGeometry(0.185, 0.075, 0.12, 4, 2, 2), [0, 0.2, 0]);
    k.bow([0, 0.15, 0.065], 0.26, [PI / 2, 0, 0]);
  },
  duck: (k) => {
    k.ball(0.15, [0, -0.06, 0], [0.9, 0.74, 1.15]).ball(0.092, [0, 0.115, 0.085]);
    k.add(new THREE.ConeGeometry(0.045, 0.1, 8, 2), [0, 0.1, 0.205], [PI / 2, 0, 0], [1.25, 1, 0.5]);
    k.add(new THREE.ConeGeometry(0.06, 0.13, 8, 2), [0, 0.03, -0.185], [-0.75, 0, 0], [1.2, 1, 0.5]);
    for (const s of [-1, 1]) k.ball(0.075, [s * 0.125, -0.04, -0.02], [0.4, 0.7, 1.2]);
    k.band(0.055, [0, 0.035, 0.06], [PI / 2 + 0.25, 0, 0]).bow([0, 0.03, 0.115], 0.22, [1.1, 0, 0]);
  },
  broom: (k) => {
    k.rod(0.015, 0.017, 0.62, [0, 0.16, 0]);
    k.add(new THREE.ConeGeometry(0.095, 0.3, 12, 4), [0, -0.27, 0]);
    k.band(0.035, [0, -0.15, 0]).band(0.05, [0, -0.2, 0]).bow([0, -0.13, 0.03], 0.24, [PI / 2, 0, 0]);
  },
  cat: (k) => {
    k.ball(0.14, [0, -0.07, 0], [0.92, 1.05, 0.85]).ball(0.105, [0, 0.125, 0.03], [1.12, 0.95, 0.95]);
    for (const s of [-1, 1]) {
      k.add(new THREE.ConeGeometry(0.042, 0.085, 6, 2), [s * 0.07, 0.225, 0.02], [0, 0, -s * 0.3]);
      k.ball(0.045, [s * 0.065, -0.185, 0.09], [1, 0.7, 1.3]);
    }
    k.add(new THREE.TorusGeometry(0.1, 0.022, 8, 16, PI * 1.15), [0.175, -0.07, -0.05], [0, 0.3, -1.6]);
    k.band(0.07, [0, 0.055, 0.015]).bow([0, 0.05, 0.085], 0.24, [1.2, 0, 0]);
  },
  cactus: (k) => {
    k.add(new THREE.CapsuleGeometry(0.062, 0.26, 6, 12), [0, 0.04, 0]);
    for (const [s, y] of [[-1, 0], [1, 0.07]] as const) {
      k.add(new THREE.TorusGeometry(0.065, 0.032, 8, 8, PI / 2), [s * 0.065, y + 0.065, 0], [0, 0, s > 0 ? -PI / 2 : PI]);
      k.add(new THREE.CapsuleGeometry(0.032, 0.07, 4, 10), [s * 0.13, y + 0.1, 0]);
    }
    k.rod(0.1, 0.075, 0.12, [0, -0.185, 0]);
    k.band(0.1, [0, -0.14, 0]).bow([0, -0.14, 0.1], 0.26, [PI / 2, 0, 0]);
  },
  sword: (k) => {
    k.rod(0.026, 0.026, 0.2, [0, -0.26, 0]).rod(0.034, 0.034, 0.03, [0, -0.15, 0]).rod(0.032, 0.032, 0.03, [0, -0.35, 0]);
    k.rod(0.022, 0.022, 0.5, [0, 0.11, 0]).ball(0.022, [0, 0.36, 0]);
    k.band(0.027, [0, -0.2, 0]).bow([0, -0.2, 0.025], 0.2, [PI / 2, 0, 0]);
  },
};

export class Package {
  readonly group = new THREE.Group();
  readonly hit: THREE.Mesh;
  /** Width, height and depth at size 1. */
  readonly dims: THREE.Vector3;
  private body = new THREE.Group();
  private lid: THREE.Group | null = null;
  private lidY = 0;
  /** Where it goes, in room coordinates. */
  home = new THREE.Vector3();
  turn = new THREE.Quaternion();
  size = 1;
  shake = 0;
  hover = false;
  /** 0 sits still under the tree, 1 floats in front of you. */
  float = 0;
  /** Seconds before it starts moving to where it belongs. */
  delay = 0;
  speed = 9;
  private scale = 0.0001;
  private scaleV = 0;
  private hop = 0;
  private hopV = 0;
  private lidV: THREE.Vector3 | null = null;
  private gone = false;
  private seed = Math.random() * 10;

  constructor(
    readonly shape: Shape,
    readonly paper: Paper,
  ) {
    const mat = wrapMaterial();
    const box = BOXES[shape];
    const k = new Wrapper();
    if (box) {
      const [w, h, d] = box;
      const rib = Math.min(w, d) * 0.15;
      const bh = h * 0.8;
      const lh = h * 0.24;
      const span = Math.max(w, h, d) * 1.1;
      k.add(openBox(w, bh, d, 2));
      k.strap(new THREE.BoxGeometry(rib, bh, d * 1.012)).strap(new THREE.BoxGeometry(w * 1.012, bh, rib));
      k.strap(new THREE.BoxGeometry(w * 0.96, 0.002, d * 0.96), [0, bh * 0.502, 0]);
      const top = new Wrapper();
      const [lw, ld] = [w * 1.06, d * 1.06];
      top.add(openBox(lw, lh, ld, 3));
      top.strap(new THREE.BoxGeometry(rib, lh * 1.03, ld * 1.012)).strap(new THREE.BoxGeometry(lw * 1.012, lh * 1.03, rib));
      top.bow([0, lh / 2, 0], Math.min(w, d) * 1.05);
      const base = new THREE.Mesh(k.done(paper, 0, span), mat);
      base.position.y = -h * 0.1;
      this.lid = new THREE.Group();
      this.lid.add(new THREE.Mesh(top.done(paper, 0, span), mat));
      this.lidY = h * 0.5 - lh * 0.5 + 0.002;
      this.body.add(base, this.lid);
      this.dims = new THREE.Vector3(lw, h, ld);
    } else {
      ODD[shape]!(k);
      const g = k.done(paper, 0.009, 0.5);
      g.computeBoundingBox();
      const c = g.boundingBox!.getCenter(new THREE.Vector3());
      g.translate(-c.x, -c.y, -c.z);
      this.dims = g.boundingBox!.getSize(new THREE.Vector3());
      this.body.add(new THREE.Mesh(g, mat));
    }
    this.group.add(this.body);
    const pad = (v: number) => Math.max(v * 1.1, 0.13);
    this.hit = new THREE.Mesh(new THREE.BoxGeometry(pad(this.dims.x), pad(this.dims.y), pad(this.dims.z)), new THREE.MeshBasicMaterial());
    this.hit.visible = false; // raycasts still see it
    this.group.add(this.hit);
  }

  get open() {
    return this.lidV !== null || this.gone;
  }
  /** The size that makes any of them about this many meters. */
  fit(meters: number) {
    return meters / Math.max(this.dims.x, this.dims.y, this.dims.z);
  }

  /** A little jump, like something inside wants out. */
  jump(v = 0.9) {
    this.hopV = v;
  }

  blowLid() {
    if (this.lid) this.lidV = new THREE.Vector3((Math.random() - 0.5) * 0.9, 2.5, -0.5);
    else {
      this.gone = true;
      this.size = 0;
      this.scale *= 0.2;
    }
  }

  /** Skips the trip: it is already where it belongs. */
  settle() {
    this.delay = 0;
    this.group.position.copy(this.home);
    this.group.quaternion.copy(this.turn);
  }

  update(t: number, dt: number) {
    const g = this.group;
    if (this.delay > 0) {
      this.delay -= dt;
      g.visible = this.scale > 0.01;
      return;
    }
    const k = 1 - Math.exp(-dt * this.speed);
    g.position.lerp(this.home, k);
    g.quaternion.slerp(this.turn, k);
    this.scaleV += ((this.size - this.scale) * 170 - this.scaleV * 15) * dt;
    this.scale = Math.max(0.0001, this.scale + this.scaleV * dt);
    g.scale.setScalar(this.scale * (this.hover ? 1.08 : 1));
    g.visible = this.scale > 0.01;

    this.hopV -= 5.5 * dt;
    this.hop += this.hopV * dt;
    if (this.hop < 0) {
      this.hop = 0;
      this.hopV = this.hopV < -0.25 ? -this.hopV * 0.4 : 0;
    }
    const s = this.shake;
    const f = this.float;
    const b = this.body;
    b.position.set(Math.sin(t * 47) * 0.012 * s, (this.hop + Math.sin(t * 1.5 + this.seed) * 0.012 * f) / Math.max(0.3, this.scale), Math.sin(t * 39) * 0.008 * s);
    b.rotation.set(Math.sin(t * 33) * 0.05 * s, Math.sin(t * 0.6 + this.seed) * 0.16 * f + Math.sin(t * 29) * 0.06 * s, Math.sin(t * 41) * 0.13 * s + (this.hop > 0 ? Math.sin(t * 30) * 0.06 : 0));

    if (!this.lid) return;
    if (this.lidV) {
      this.lidV.y -= 5 * dt;
      this.lid.position.addScaledVector(this.lidV, dt);
      this.lid.rotation.x -= dt * 7;
      this.lid.rotation.z += dt * 4;
      if (this.lid.position.y < -2) this.lid.visible = false;
    } else {
      this.lid.position.y = this.lidY + Math.abs(Math.sin(t * 37)) * 0.02 * s;
      this.lid.rotation.z = Math.sin(t * 31) * 0.05 * s;
    }
  }

  dispose() {
    this.group.traverse((o) => {
      if (o instanceof THREE.Mesh) o.geometry.dispose();
    });
    (this.hit.material as THREE.Material).dispose();
  }
}
