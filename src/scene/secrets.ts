// Everything in the cabin that has a sign saying not to touch it, and a few things that should have one.
import * as THREE from 'three';
import { SANS } from '../brand';
import { sfx } from '../audio';
import { Kit } from './kit';
import type { buildRoom, V3 } from './room';
import type { buildTree } from './tree';

export type Secret = 'socks' | 'chair' | 'window' | 'fire' | 'cauldron' | 'owl' | 'clock' | 'broom';
export const SECRETS: Secret[] = ['socks', 'chair', 'window', 'fire', 'cauldron', 'owl', 'clock', 'broom'];
/** Shown when you point at one. */
export const SECRET_NAME: Record<Secret, string> = {
  socks: 'Don’t touch the socks',
  chair: 'Don’t sit there',
  window: 'Don’t open the window',
  fire: 'Don’t poke the fire',
  cauldron: 'Don’t drink that',
  owl: 'Don’t wake the owl',
  clock: 'Don’t touch the clock',
  broom: 'Don’t ride the broom',
};

interface Host {
  room: ReturnType<typeof buildRoom>;
  tree: ReturnType<typeof buildTree>;
  world: THREE.Group;
  say: (text: string, at: V3, seconds?: number) => void;
  gold: (p: THREE.Vector3, n: number, spread?: number, speed?: number, life?: number, size?: number) => void;
  snow: (p: THREE.Vector3, n: number, spread?: number, speed?: number, life?: number, size?: number) => void;
  /** Every present hops. */
  hop: (power: number) => void;
}

const LINES: Record<Secret, string[]> = {
  socks: ['Occupied.', 'We said. DON’T. TOUCH.', 'Fine. You want a show?'],
  chair: ['I was comfortable.', 'Now I’m hungry.', 'It’s bath night. Do you MIND?', 'Never happened. I’m a chair.'],
  window: ['FINALLY. I’ve been out here since Thanksgiving.', 'Rude.'],
  fire: ['Ho ho… wrong house. Carry on.', 'Does this chimney look BIG to you?'],
  cauldron: ['Not soup. Definitely not soup.', 'You had seconds?!'],
  owl: ['Your letter is late. So am I.', 'Who? No, really. WHO?', 'I can do this all night.'],
  clock: ['It’s Christmas! …Now it isn’t.', 'Stop that. I have one job.'],
  broom: ['Muggles.', 'I don’t do left turns.'],
};

const ease = (k: number) => k * k * (3 - 2 * k);
const bell = (t: number, up: number, stay: number, down: number) => {
  if (t < 0 || t > up + stay + down) return 0;
  return t < up ? ease(t / up) : t < up + stay ? 1 : 1 - ease((t - up - stay) / down);
};
const springy = (t: number) => (t <= 0 ? 0.001 : 1 - Math.exp(-t * 5) * Math.cos(t * 13));

export class Secrets {
  readonly found = new Set<Secret>();
  /** Somebody touched one. */
  onFound: (id: Secret, first: boolean) => void = () => {};
  private hits: THREE.Mesh[] = [];
  private since = Object.fromEntries(SECRETS.map((s) => [s, 1e3])) as Record<Secret, number>;
  private taps = Object.fromEntries(SECRETS.map((s) => [s, 0])) as Record<Secret, number>;
  private eyes: THREE.Group[];
  private yeti = new THREE.Group();
  private boots: THREE.Group;
  private forms: THREE.Group[];
  private form = 0;
  private legs: THREE.Object3D[] = [];
  private jaw: THREE.Object3D | null = null;
  private open = 0;
  private openTo = 0;
  private loop: THREE.CatmullRomCurve3;
  private v = new THREE.Vector3();
  private handsTurn = 0;

  constructor(private host: Host) {
    const { spots, parts } = host.room;
    const [mx, my, mz] = spots.mantel;
    const [wx, wy, wz] = spots.window;
    const box = (id: Secret, w: number, h: number, d: number, p: V3) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d));
      m.visible = false;
      m.position.set(...p);
      m.userData.id = id;
      this.hits.push(m);
      host.world.add(m);
    };
    box('socks', 1.0, 0.36, 0.14, [mx, my - 0.3, mz + 0.12]);
    box('owl', 0.18, 0.28, 0.18, [mx - 0.28, my + 0.13, mz - 0.05]);
    box('clock', 0.24, 0.26, 0.14, [mx, my + 0.12, mz - 0.05]);
    box('fire', 0.7, 0.52, 0.3, [mx, 0.32, mz - 0.12]);
    box('window', 1.1, 1.2, 0.16, [wx, wy, wz + 0.1]);
    box('chair', 0.86, 1.2, 0.86, [spots.chair[0], 0.6, spots.chair[2]]);
    box('cauldron', 0.42, 0.44, 0.42, [spots.cauldron[0], 0.22, spots.cauldron[2]]);
    box('broom', 0.26, 1.6, 0.24, [-0.8, 0.8, wz + 0.34]);

    // eyes that were in the socks all along
    this.eyes = parts.socks.map((sock) => {
      const k = new Kit();
      for (const s of [-1, 1]) {
        k.ball(0.021, '#ffffff', [s * 0.026, 0.012, 0.018], { f: 'gloss' });
        k.ball(0.009, '#140806', [s * 0.026, 0.012, 0.037], { f: 'gloss' });
      }
      const g = k.done();
      g.scale.setScalar(0.001);
      sock.add(g);
      return g;
    });

    this.forms = [this.reindeer(), this.mimic(), this.bath()];
    this.forms.forEach((f) => {
      f.position.set(...spots.chair);
      f.rotation.y = spots.chairTurn;
      f.visible = false;
      host.world.add(f);
    });

    // who lives outside
    const y = new Kit();
    y.ball(0.3, '#e8eef9', [0, 0, 0], { s: [1, 1.1, 0.8] });
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      y.cone(0.06, 0.16, '#dbe5f6', [Math.cos(a) * 0.28, Math.sin(a) * 0.31, 0.02], { r: [0.3, 0, a - Math.PI / 2] });
    }
    y.ball(0.2, '#9fb7dc', [0, -0.02, 0.13], { s: [1, 1, 0.6] });
    y.eyes([0, 0.05, 0.24], 0.032, 0.15);
    y.cone(0.03, 0.17, '#e8782a', [0, -0.02, 0.31], { r: [Math.PI / 2, 0, 0] });
    y.box(0.2, 0.03, 0.02, '#23314f', [0, -0.12, 0.22]);
    for (const s of [-1, 0, 1]) y.cone(0.018, 0.045, '#ffffff', [s * 0.06, -0.14, 0.23], { r: [Math.PI, 0, 0] });
    y.cyl(0.17, 0.2, 0.07, '#b3202c', [0, 0.27, 0], { r: [0, 0, 0.1] });
    y.cone(0.16, 0.26, '#b3202c', [-0.02, 0.4, 0], { r: [0, 0, 0.35] });
    y.ball(0.045, '#ffffff', [-0.08, 0.51, 0]);
    this.yeti.add(y.done());
    this.yeti.visible = false;
    host.world.add(this.yeti);

    // and who got the address wrong
    const b = new Kit();
    for (const s of [-1, 1]) {
      b.cyl(0.06, 0.055, 0.34, '#a3202c', [s * 0.09, 0.26, 0]);
      b.cyl(0.068, 0.068, 0.05, '#ffffff', [s * 0.09, 0.1, 0]);
      b.cyl(0.052, 0.05, 0.13, '#17100e', [s * 0.09, 0.03, 0], { f: 'gloss' });
      b.ball(0.055, '#17100e', [s * 0.09, -0.02, 0.04], { s: [0.95, 0.65, 1.7], f: 'gloss' });
    }
    this.boots = new THREE.Group();
    this.boots.add(b.done());
    this.boots.visible = false;
    host.world.add(this.boots);

    const start = parts.broom.position;
    this.loop = new THREE.CatmullRomCurve3(
      [[start.x, start.y, start.z], [-1.5, 1.6, -2.4], [-1.1, 1.9, -1.2], [0.4, 1.5, -0.9], [1.4, 1.9, -1.8], [0.6, 2.3, -3.0], [-0.9, 2.1, -2.9], [-1.3, 1.4, -1.6], [-0.7, 1.2, -2.6], [start.x, start.y, start.z]].map((p) => new THREE.Vector3(...(p as V3))),
    );
    host.world.add(signs(host.room));
  }

  /** Which one does this ray hit? */
  cast(ray: THREE.Raycaster): { what: Secret; distance: number } | null {
    const hit = ray.intersectObjects(this.hits, false)[0];
    return hit ? { what: hit.object.userData.id as Secret, distance: hit.distance } : null;
  }

  /** Where the name of it floats. */
  where(id: Secret): V3 {
    const m = this.hits.find((h) => h.userData.id === id)!;
    const height = (m.geometry as THREE.BoxGeometry).parameters.height;
    return [m.position.x, m.position.y + height / 2 + 0.1, m.position.z + 0.12];
  }

  touch(id: Secret) {
    // let a gag finish before it starts again
    if (this.since[id] < 1.1) return;
    const n = this.taps[id]++;
    this.since[id] = 0;
    const line = LINES[id][n % LINES[id].length]!;
    const at = this.where(id);
    const { host } = this;
    switch (id) {
      case 'socks':
        sfx.boing();
        break;
      case 'chair': {
        this.form = (n % 4) + 1;
        this.host.gold(this.v.set(at[0], 0.6, at[2]), 40, 0.35, 0.5, 1.1, 0.09);
        sfx.boom();
        if (this.form === 1) sfx.gallop();
        else if (this.form === 2) sfx.growl();
        else if (this.form === 3) sfx.plop();
        at[1] += 0.3;
        break;
      }
      case 'window':
        this.openTo = n % 2 ? 0 : 1;
        sfx.creak();
        if (this.openTo) sfx.wind();
        at[1] -= 0.35;
        break;
      case 'fire':
        sfx.boom();
        sfx.whoosh();
        break;
      case 'cauldron':
        sfx.plop();
        sfx.sparkle();
        host.hop(1.3);
        break;
      case 'owl':
        sfx.hoot();
        break;
      case 'clock':
        sfx.gong();
        break;
      case 'broom':
        sfx.whoosh();
        break;
    }
    if (id !== 'socks' || n % 3 !== 2) host.say(line, at, 3.2);
    else host.say(line, at, 2);
    const first = !this.found.has(id);
    this.found.add(id);
    this.onFound(id, first);
  }

  update(t: number, dt: number) {
    const { host, since } = this;
    const { parts, spots, floo } = host.room;
    for (const id of SECRETS) since[id] += dt;

    // ——— socks: peek out, then a chorus line ———
    const show = this.taps.socks > 0 && (this.taps.socks - 1) % 3 === 2;
    const st = since.socks;
    const peek = show ? bell(st, 0.3, 7.5, 0.4) : bell(st, 0.14, 2.4, 0.3);
    parts.socks.forEach((sock, i) => {
      const beat = st * 9.2;
      const shake = Math.exp(-st * 2.4) * Math.sin(st * 26 + i * 1.7) * 0.4;
      const kick = show ? bell(st - 0.4, 0.2, 6.6, 0.4) : 0;
      sock.rotation.z = shake + kick * Math.sin(beat + (i % 2) * Math.PI) * 0.62;
      sock.rotation.x = -kick * Math.max(0, Math.sin(beat * 0.5 + i)) * 0.7;
      sock.scale.y = 1 + kick * Math.abs(Math.sin(beat)) * 0.16;
      const e = this.eyes[i]!;
      const s = Math.max(0.001, peek * (show || i === (this.taps.socks - 1) % 3 || st < 1.6 ? 1 : 0));
      e.scale.set(s, s * (Math.sin(t * 2.3 + i) > 0.97 ? 0.1 : 1), s);
      e.position.set(Math.sin(t * 1.7 + i) * 0.006, peek * 0.028, 0);
    });

    // ——— armchair: never the same furniture twice ———
    const ct = since.chair;
    const shown = this.form % 4;
    const grow = springy(ct - 0.06);
    parts.seat.visible = shown === 0 || shown === 2;
    parts.seat.scale.setScalar(ct < 1.5 ? Math.max(0.01, grow) : 1);
    this.forms.forEach((f, i) => {
      f.visible = shown === i + 1;
      if (f.visible) f.scale.setScalar(ct < 1.5 ? Math.max(0.01, grow) : 1);
    });
    if (shown === 1) {
      const run = bell(ct, 0.1, 1.5, 0.5);
      const deer = this.forms[0]!;
      deer.position.y = Math.abs(Math.sin(ct * 12)) * 0.09 * run;
      deer.rotation.y = spots.chairTurn + Math.sin(t * 0.7) * 0.12;
      this.legs.forEach((l, i) => (l.rotation.x = Math.sin(ct * 24 + (i % 2 ^ (i >> 1)) * Math.PI) * 0.7 * run));
    } else if (shown === 2) {
      const chew = ct < 2.2 ? Math.abs(Math.sin(ct * 9)) : Math.max(0, Math.sin(t * 1.4) - 0.8) * 2.5;
      parts.seat.rotation.x = -chew * 0.06;
      if (this.jaw) this.jaw.rotation.x = chew * 0.34;
    } else if (shown === 3) {
      const duck = this.forms[2]!.children[0]!.children[0];
      if (duck) {
        duck.position.y = 0.6 + Math.sin(t * 2.1) * 0.012;
        duck.rotation.z = Math.sin(t * 1.6) * 0.1;
      }
      if (Math.random() < dt * 5) host.snow(this.v.set(spots.chair[0], 0.72, spots.chair[2]), 1, 0.2, 0.08, 1.4, 0.05);
    }
    if (shown !== 2) parts.seat.rotation.x = 0;

    // ——— window ———
    this.open += (this.openTo - this.open) * Math.min(1, dt * (this.openTo ? 5 : 9));
    const gust = this.openTo ? Math.exp(-since.window * 0.8) : 0;
    parts.sashes[0]!.rotation.y = -this.open * (1.95 + Math.sin(t * 3) * 0.05);
    parts.sashes[1]!.rotation.y = this.open * (1.95 + Math.sin(t * 3.4 + 1) * 0.05);
    if (this.openTo && Math.random() < dt * (12 + gust * 130)) {
      const [x, y, z] = spots.window;
      host.snow(this.v.set(x + (Math.random() - 0.5) * 0.7, y + (Math.random() - 0.4) * 0.7, z + 0.2 + Math.random() * (0.5 + gust * 2.4)), 1 + Math.round(gust * 3), 0.16, 0.22, 2.6, 0.035);
    }
    const here = this.openTo ? ease(THREE.MathUtils.clamp((since.window - 0.5) / 0.7, 0, 1)) : 1 - ease(THREE.MathUtils.clamp(since.window / 0.25, 0, 1));
    this.yeti.visible = (this.taps.window > 0 && here > 0.01) || this.openTo === 1;
    this.yeti.position.set(spots.window[0], spots.window[1] - 0.95 + here * 0.78 + Math.sin(t * 1.8) * 0.012, spots.window[2] - 0.22);
    this.yeti.rotation.set(0, -0.2 + Math.sin(t * 0.9) * 0.2, Math.sin(t * 1.3) * 0.06);

    // ——— fire ———
    const ft = since.fire;
    floo.value = bell(ft, 0.15, 3.4, 0.9);
    const drop = bell(ft - 0.3, 0.35, 2.7, 0.35);
    this.boots.visible = drop > 0.01;
    this.boots.position.set(spots.fire[0], 0.78 - drop * 0.46, spots.fire[2]);
    this.boots.rotation.set(Math.sin(ft * 13) * 0.2 * drop, 0, Math.sin(ft * 9) * 0.1 * drop);
    if (drop > 0.2 && Math.random() < dt * 30) host.gold(this.v.set(spots.fire[0], 0.5, spots.fire[2] + 0.1), 1, 0.2, 0.2, 1, 0.03);

    // ——— cauldron ———
    const mad = bell(since.cauldron, 0.4, 8, 1.6);
    if (mad > 0) {
      host.tree.rainbow(mad, t);
      if (Math.random() < dt * 24) host.gold(this.v.set(spots.cauldron[0], spots.cauldron[1] + 0.06, spots.cauldron[2]), 2, 0.09, 0.2, 1.2, 0.05);
    } else if (since.cauldron < 20) {
      host.tree.rainbow(0, t);
      since.cauldron = 1e3;
    }

    // ——— owl: one slow look around, the long way ———
    const ot = THREE.MathUtils.clamp(since.owl / 1.5, 0, 1);
    parts.owlHead.rotation.y = ease(ot) * Math.PI * 2 + Math.sin(t * 0.5) * 0.35 * (ot === 1 ? 1 : 0);
    parts.owlHead.rotation.z = Math.sin(t * 0.8) * 0.1;

    // ——— clock ———
    const spin = bell(since.clock, 0.1, 1.7, 0.6);
    this.handsTurn += dt * (0.05 + spin * 24);
    parts.hands.rotation.z = -this.handsTurn;
    if (since.clock > 2 && since.clock - dt <= 2) {
      host.hop(1.1);
      host.gold(host.tree.star, 60, 0.05, 0.6, 1.6, 0.07);
      sfx.fanfare();
    }

    // ——— broom: one lap around the tree ———
    const lap = since.broom / 4.6;
    const broom = parts.broom;
    if (lap < 1) {
      const u = ease(lap);
      const last = this.v.copy(broom.position);
      this.loop.getPoint(u, broom.position);
      const tangent = this.loop.getTangent(u);
      const lean = bell(lap, 0.12, 0.76, 0.12);
      broom.rotation.set(0, Math.atan2(-tangent.z, tangent.x) * lean, -1.35 * lean);
      host.gold(last, 3, 0.04, 0.08, 1.1, 0.05);
    } else {
      this.loop.getPoint(0, broom.position);
      broom.rotation.set(0, 0, Math.sin(t * 22) * 0.05 * Math.exp(-(since.broom - 4.6) * 3));
    }
  }

  // ——— what the armchair turns into ———

  private reindeer() {
    const hide = '#8c2a2a'; // still leather
    const k = new Kit();
    k.pill(0.17, 0.34, hide, [0, 0.62, 0], { r: [Math.PI / 2, 0, 0] });
    k.pill(0.085, 0.2, hide, [0, 0.82, 0.3], { r: [0.55, 0, 0] });
    k.ball(0.12, hide, [0, 1.0, 0.4], { s: [0.95, 0.95, 1.2] });
    k.ball(0.085, '#b04a42', [0, 0.95, 0.53], { s: [1, 0.85, 1] });
    k.ball(0.042, '#ff2d2d', [0, 0.98, 0.62], { f: 'glow' });
    k.eyes([0, 1.04, 0.5], 0.026, 0.12);
    for (const s of [-1, 1]) {
      k.ball(0.05, hide, [s * 0.13, 1.08, 0.34], { s: [1.5, 0.6, 0.4], r: [0, 0, s * 0.5] });
      k.hose([[s * 0.05, 1.1, 0.36], [s * 0.12, 1.24, 0.32], [s * 0.2, 1.34, 0.36], [s * 0.2, 1.46, 0.38]], 0.014, '#d9b98a');
      k.hose([[s * 0.12, 1.24, 0.32], [s * 0.08, 1.34, 0.36], [s * 0.08, 1.4, 0.4]], 0.011, '#d9b98a');
      k.hose([[s * 0.2, 1.34, 0.36], [s * 0.28, 1.4, 0.36]], 0.011, '#d9b98a');
    }
    k.ball(0.05, '#f1e6d2', [0, 0.72, -0.32]);
    // the cushion did not make it
    k.soft(0.3, 0.07, 0.3, 0.03, '#c99a4b', [0, 0.82, -0.02]);
    k.ring(0.1, 0.02, '#1f5a41', [0, 0.84, 0.3], { r: [1.2, 0, 0] });
    k.ball(0.025, '#d8ae5a', [0, 0.76, 0.4], { f: 'metal' });
    for (const [x, z] of [[-0.1, 0.17], [0.1, 0.17], [-0.1, -0.17], [0.1, -0.17]] as const) {
      const leg = k.part([x, 0.52, z]);
      leg.cyl(0.035, 0.026, 0.46, hide, [0, -0.24, 0]);
      leg.cyl(0.034, 0.038, 0.07, '#2a1410', [0, -0.485, 0]);
      this.legs.push(leg.group);
    }
    const g = new THREE.Group();
    g.add(k.done());
    return g;
  }

  /** Eyes, teeth and a tongue for the chair that is already there. */
  private mimic() {
    const k = new Kit();
    for (const s of [-1, 1]) {
      k.ball(0.085, '#fff4c9', [s * 0.15, 1.02, -0.2], { f: 'gloss' });
      k.ball(0.036, '#140806', [s * 0.14, 1.01, -0.122], { f: 'gloss', s: [0.55, 1.3, 0.6] });
      k.box(0.17, 0.035, 0.05, '#5e1717', [s * 0.15, 1.12, -0.15], { r: [0, 0, s * 0.35] });
    }
    for (let i = 0; i < 7; i++) k.cone(0.034, 0.1, '#fff8e6', [-0.21 + i * 0.07, 0.6, -0.12], { r: [Math.PI, 0, 0] });
    k.box(0.5, 0.17, 0.03, '#2a0808', [0, 0.62, -0.19]);
    const jaw = k.part([0, 0.5, -0.16]);
    for (let i = 0; i < 6; i++) jaw.cone(0.034, 0.1, '#fff8e6', [-0.175 + i * 0.07, 0.07, 0.42]);
    jaw.soft(0.2, 0.035, 0.52, 0.016, '#e0567c', [0, 0.06, 0.3]);
    jaw.soft(0.2, 0.2, 0.035, 0.016, '#e0567c', [0, -0.02, 0.55], { r: [-0.15, 0, 0] });
    this.jaw = jaw.group;
    const g = new THREE.Group();
    g.add(k.done());
    return g;
  }

  private bath() {
    const k = new Kit();
    // first, so update() knows where to find it
    const duck = k.part([0, 0.6, 0.05]);
    duck.ball(0.12, '#ffd23a', [0, 0, 0], { f: 'gloss', s: [0.9, 0.75, 1.15] });
    duck.ball(0.085, '#ffd23a', [0, 0.14, 0.07], { f: 'gloss' });
    duck.cone(0.035, 0.07, '#f07a1c', [0, 0.13, 0.17], { r: [Math.PI / 2, 0, 0], s: [1.4, 1, 0.6] });
    duck.eyes([0, 0.17, 0.13], 0.014, 0.07);
    duck.cone(0.06, 0.12, '#b3202c', [0, 0.26, 0.05], { r: [-0.2, 0, 0] });
    duck.ball(0.022, '#ffffff', [0, 0.32, 0.04]);
    k.lathe([[0, 0.2], [0.26, 0.2], [0.34, 0.3], [0.39, 0.6], [0.43, 0.63], [0.41, 0.66], [0.36, 0.63], [0.31, 0.32], [0, 0.28]], '#f4ead8', [0, 0, 0], { f: 'gloss', s: [0.95, 1, 0.8] });
    k.cyl(0.35, 0.35, 0.02, '#bfe4f2', [0, 0.57, 0], { s: [0.95, 1, 0.8], f: 'gloss' });
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4;
      const r = 0.16 + (i % 5) * 0.035;
      k.ball(0.04 + (i % 3) * 0.016, '#ffffff', [Math.cos(a) * r, 0.6, Math.sin(a) * r * 0.8]);
    }
    for (const [x, z] of [[-0.2, 0.15], [0.2, 0.15], [-0.2, -0.15], [0.2, -0.15]] as const) k.ball(0.05, '#d8ae5a', [x, 0.13, z], { s: [1, 2.2, 1], f: 'metal' });
    k.hose([[0.36, 0.6, 0], [0.4, 0.82, 0], [0.3, 0.88, 0], [0.26, 0.8, 0]], 0.02, '#d8ae5a', { f: 'metal' });
    const g = new THREE.Group();
    g.add(k.done());
    return g;
  }
}

/** Little boards with big warnings. One texture, one draw call. */
function signs(room: ReturnType<typeof buildRoom>) {
  const { mantel, window: win, chair, chairTurn, cauldron } = room.spots;
  const all: { text: string[]; p: V3; r: V3; w: number }[] = [
    { text: ['DO NOT TOUCH', 'THE SOCKS'], p: [mantel[0] + 0.02, mantel[1] + 0.52, mantel[2] - 0.08], r: [0, 0, -0.05], w: 0.5 },
    { text: ['DO NOT OPEN', 'THE WINDOW'], p: [win[0] + 0.03, win[1] - 0.72, win[2] + 0.17], r: [0, 0, 0.04], w: 0.46 },
    { text: ['DO NOT SIT', 'IT’S NOT A CHAIR'], p: [chair[0] + Math.sin(chairTurn) * 0.42, 0.3, chair[2] + Math.cos(chairTurn) * 0.42], r: [0, chairTurn, -0.06], w: 0.42 },
    { text: ['THIS IS', 'NOT SOUP'], p: [cauldron[0] + 0.1, 0.14, cauldron[2] + 0.24], r: [-0.12, 0.45, 0.05], w: 0.3 },
  ];
  const W = 512;
  const H = 208;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H * all.length;
  const c = canvas.getContext('2d')!;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const geo: number[] = [];
  const uv: number[] = [];
  const m = new THREE.Matrix4();
  const v = new THREE.Vector3();
  all.forEach((s, i) => {
    const y = i * H;
    c.fillStyle = '#d8b07a';
    c.fillRect(0, y, W, H);
    c.fillStyle = 'rgba(110,62,28,0.22)';
    for (let j = 0; j < 9; j++) c.fillRect(0, y + 12 + j * 23 + Math.sin(j * 5) * 6, W, 2 + (j % 3));
    c.strokeStyle = '#4a2713';
    c.lineWidth = 12;
    c.strokeRect(10, y + 10, W - 20, H - 20);
    c.fillStyle = '#a01420';
    s.text.forEach((line, j) => {
      let size = 74;
      do c.font = `800 ${size}px ${SANS}`;
      while (c.measureText(line).width > W - 60 && --size > 20);
      c.fillText(line, W / 2, y + H / 2 + (j - 0.5) * 80);
    });
    m.compose(v.set(...s.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...s.r)), new THREE.Vector3(1, 1, 1));
    const [hw, hh] = [s.w / 2, (s.w * H) / W / 2];
    const [v0, v1] = [1 - (i + 1) / all.length, 1 - i / all.length];
    for (const [x, yy, a, b] of [[-1, -1, 0, v0], [1, -1, 1, v0], [1, 1, 1, v1], [-1, -1, 0, v0], [1, 1, 1, v1], [-1, 1, 0, v1]] as const) {
      geo.push(...new THREE.Vector3(x * hw, yy * hh, 0).applyMatrix4(m).toArray());
      uv.push(a, b);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(geo, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, color: '#e0b890', side: THREE.DoubleSide }));
}
