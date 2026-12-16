// A tiny sculpting kit. Every gift is made of Three.js primitives: each call adds a tinted shape,
// and done() merges them into one mesh per finish, so a 40-piece cat costs two or three draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type Finish = 'matte' | 'gloss' | 'metal' | 'glow' | 'glass';
export type V3 = [number, number, number];
export interface Opts {
  r?: V3;
  s?: V3 | number;
  f?: Finish;
}

const finishes: Record<Finish, THREE.Material> = {
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }),
  gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.5 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  glass: new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.05,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  }),
};

const matrix = new THREE.Matrix4();
const quat = new THREE.Quaternion();
const euler = new THREE.Euler();

export class Kit {
  readonly group = new THREE.Group();
  private bins = new Map<Finish, THREE.BufferGeometry[]>();
  private children: Kit[] = [];

  add(geo: THREE.BufferGeometry, color: THREE.ColorRepresentation, p: V3 = [0, 0, 0], o: Opts = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const s = typeof o.s === 'number' ? new THREE.Vector3().setScalar(o.s) : new THREE.Vector3(...(o.s ?? [1, 1, 1]));
    quat.setFromEuler(euler.set(...(o.r ?? [0, 0, 0])));
    g.applyMatrix4(matrix.compose(new THREE.Vector3(...p), quat, s));
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    const c = new THREE.Color(color);
    const n = g.attributes.position!.count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) colors.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const finish = o.f ?? 'matte';
    if (!this.bins.has(finish)) this.bins.set(finish, []);
    this.bins.get(finish)!.push(g);
    return this;
  }

  box(w: number, h: number, d: number, color: THREE.ColorRepresentation, p?: V3, o?: Opts) {
    return this.add(new THREE.BoxGeometry(w, h, d), color, p, o);
  }
  /** Box with soft edges. */
  soft(w: number, h: number, d: number, radius: number, color: THREE.ColorRepresentation, p?: V3, o?: Opts) {
    return this.add(new RoundedBoxGeometry(w, h, d, 4, radius), color, p, o);
  }
  ball(r: number, color: THREE.ColorRepresentation, p?: V3, o?: Opts) {
    return this.add(new THREE.SphereGeometry(r, 24, 16), color, p, o);
  }
  cyl(top: number, bottom: number, h: number, color: THREE.ColorRepresentation, p?: V3, o?: Opts) {
    return this.add(new THREE.CylinderGeometry(top, bottom, h, 28), color, p, o);
  }
  cone(r: number, h: number, color: THREE.ColorRepresentation, p?: V3, o?: Opts) {
    return this.add(new THREE.ConeGeometry(r, h, 24), color, p, o);
  }
  ring(r: number, tube: number, color: THREE.ColorRepresentation, p?: V3, o?: Opts, arc = Math.PI * 2) {
    return this.add(new THREE.TorusGeometry(r, tube, 10, 36, arc), color, p, o);
  }
  pill(r: number, len: number, color: THREE.ColorRepresentation, p?: V3, o?: Opts) {
    return this.add(new THREE.CapsuleGeometry(r, len, 6, 16), color, p, o);
  }
  lathe(points: [number, number][], color: THREE.ColorRepresentation, p?: V3, o?: Opts) {
    const g = new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 36);
    return this.add(g, color, p, o);
  }
  /** A flat outline given thickness. */
  slab(points: [number, number][], depth: number, color: THREE.ColorRepresentation, p?: V3, o?: Opts) {
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    return this.shape(shape, depth, color, p, o);
  }
  shape(shape: THREE.Shape, depth: number, color: THREE.ColorRepresentation, p?: V3, o?: Opts) {
    const bevel = Math.min(depth * 0.3, 0.03);
    const g = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      curveSegments: 12,
    });
    g.translate(0, 0, -depth / 2);
    return this.add(g, color, p, o);
  }
  /** A bendy tube through a few points. */
  hose(points: V3[], r: number, color: THREE.ColorRepresentation, o?: Opts) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    return this.add(new THREE.TubeGeometry(curve, 28, r, 10), color, undefined, o);
  }

  /** Two shiny eyes looking down +z. */
  eyes(p: V3, size = 0.05, gap = 0.16) {
    for (const side of [-1, 1]) {
      this.ball(size, '#1d0a16', [p[0] + (side * gap) / 2, p[1], p[2]], { f: 'gloss', s: [1, 1.2, 0.7] });
      this.ball(size * 0.34, '#ffffff', [p[0] + (side * gap) / 2 + size * 0.3, p[1] + size * 0.5, p[2] + size * 0.6], {
        f: 'glow',
      });
    }
    return this;
  }
  smile(p: V3, r = 0.07, tube = 0.014, color: THREE.ColorRepresentation = '#1d0a16') {
    return this.ring(r, tube, color, p, { r: [0, 0, Math.PI] }, Math.PI);
  }
  frown(p: V3, r = 0.07, tube = 0.014, color: THREE.ColorRepresentation = '#1d0a16') {
    return this.ring(r, tube, color, p, {}, Math.PI);
  }

  /** A printed surface: text or drawing on a canvas. */
  print(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, p: V3, o: Opts = {}) {
    const px = 512 / Math.max(w, h);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(w * px);
    canvas.height = Math.round(h * px);
    draw(canvas.getContext('2d')!, canvas.width, canvas.height);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map, roughness: 0.8, transparent: true, side: THREE.DoubleSide }),
    );
    mesh.userData.own = true;
    mesh.position.set(...p);
    mesh.rotation.set(...(o.r ?? [0, 0, 0]));
    this.group.add(mesh);
    return this;
  }

  /** A part that moves on its own. Its shapes are placed relative to p. */
  part(p: V3 = [0, 0, 0]) {
    const child = new Kit();
    child.group.position.set(...p);
    this.group.add(child.group);
    this.children.push(child);
    return child;
  }

  done() {
    for (const child of this.children) child.done();
    for (const [finish, geos] of this.bins) {
      const merged = mergeGeometries(geos);
      geos.forEach((g) => g.dispose());
      const mesh = new THREE.Mesh(merged, finishes[finish]);
      if (finish === 'glass') mesh.renderOrder = 2;
      this.group.add(mesh);
    }
    this.bins.clear();
    return this.group;
  }
}

export function disposeTree(root: THREE.Object3D) {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    if (o.userData.own) {
      const m = o.material as THREE.MeshStandardMaterial;
      m.map?.dispose();
      m.dispose();
    }
  });
}
