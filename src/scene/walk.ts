// Walking around the cabin: where feet can go, and the legs of somebody on a phone or a computer.
// In a headset the thumbsticks use the same floor plan (see xr.ts).
import { TREE } from './tree';

export interface Spot {
  x: number;
  z: number;
}

/** Round things nobody can stand in: the tree, the armchair and the fireplace. */
const SOLID = [
  { x: TREE.x, z: TREE.z, r: 0.95 },
  { x: 1.72, z: -1.55, r: 0.55 },
  { x: -1.62, z: -3.25, r: 0.85 },
];
const ROOM = { x: 2.4, back: -3, front: 1.75 };

/** Can somebody stand here? Without walls (passthrough) only the furniture is in the way. */
export function free(p: Spot, walls = true) {
  if (walls && (Math.abs(p.x) > ROOM.x || p.z < ROOM.back || p.z > ROOM.front)) return false;
  return SOLID.every((s) => Math.hypot(p.x - s.x, p.z - s.z) > s.r);
}

/** One step from here, sliding along whatever is in the way instead of stopping dead. */
export function step(from: Spot, dx: number, dz: number, walls = true): Spot {
  const tries = [
    { x: from.x + dx, z: from.z + dz },
    { x: from.x + dx, z: from.z },
    { x: from.x, z: from.z + dz },
  ];
  // somebody who is already inside the sofa (they walked there for real) may always walk out
  if (!free(from, walls)) return tries[0]!;
  return tries.find((p) => free(p, walls)) ?? from;
}

const SPEED = 1.5;
const KEYS: Record<string, [number, number]> = {
  KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
};
export const isStep = (code: string) => code in KEYS;

export class Walker {
  on = false;
  x = 0;
  z = 1.5;
  yaw = 0;
  pitch = -0.1;
  /** The thumbstick on the screen: right and down are positive, at most 1 long. */
  stick = { x: 0, y: 0 };
  readonly keys = new Set<string>();
  private push = 0;
  private vx = 0;
  private vz = 0;

  start() {
    Object.assign(this, { on: true, x: 0, z: 1.5, yaw: 0, pitch: -0.1, push: 0, vx: 0, vz: 0 });
  }
  stop() {
    this.on = false;
    this.keys.clear();
    this.stick.x = this.stick.y = 0;
  }
  turn(yaw: number, pitch: number) {
    this.yaw += yaw;
    this.pitch = Math.max(-1.1, Math.min(0.9, this.pitch + pitch));
  }
  /** The mouse wheel: that many meters forward, spread over the next moments. */
  roll(meters: number) {
    this.push = Math.max(-1.5, Math.min(1.5, this.push + meters));
  }
  update(dt: number) {
    let [x, y] = [this.stick.x, this.stick.y];
    for (const k of this.keys) {
      x += KEYS[k]![0];
      y += KEYS[k]![1];
    }
    const long = Math.max(1, Math.hypot(x, y));
    const k = 1 - Math.exp(-dt * 10);
    this.vx += ((x / long) * SPEED - this.vx) * k;
    this.vz += ((y / long) * SPEED - this.vz) * k;
    const rolled = this.push * k;
    this.push -= rolled;
    const right = this.vx * dt;
    const back = this.vz * dt - rolled;
    const [s, c] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    const p = step(this, right * c + back * s, -right * s + back * c);
    this.x = p.x;
    this.z = p.z;
  }
}
