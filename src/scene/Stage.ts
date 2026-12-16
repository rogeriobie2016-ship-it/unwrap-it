// The one 3D scene behind all three modes: magic window, passthrough AR and VR.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { sculpt, type Model } from '../gifts/models';
import { sfx } from '../audio';
import { Confetti } from './Confetti';
import { LIGHT, Sparks, view } from './Glow';
import { disposeTree } from './kit';
import { Package, SHAPE_NAME, SHAPES, type Shape } from './Package';
import { Bubble, Panel, type PanelSpec } from './Panel';
import { buildRoom, type V3 } from './room';
import { SECRET_NAME, SECRETS, Secrets, type Secret } from './secrets';
import { buildTree, SPOTS, TREE } from './tree';
import { Walker } from './walk';
import { PAPERS, type Paper } from './wrap';

const GIFT_SIZE = 0.44;
const WRAPPED = 0.37;
const TRAIL_SECONDS = 3.1;
const LENS = 42;
/** Seconds a gift keeps its line up. */
const TALK = 9;
/** Where the action floats, in room coordinates. */
const CENTER = new THREE.Vector3(0, 1.2, -1.35);
const UPRIGHT = new THREE.Quaternion();
export const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Thrown through an animation when the user went somewhere else in the middle of it. */
export class Cancelled extends Error {}

export interface Reveal {
  quote: string;
  initial: string;
  rarity: 'common' | 'rare' | 'legendary';
  /** Hangs in the frame when the gift is a movie poster. */
  poster?: HTMLCanvasElement | null;
}

/** A present by its number (-1 floats in front of you), the open gift, or something you were told not to touch. */
export type Target = number | 'gift' | Secret;

interface LiveGift {
  holder: THREE.Group;
  turn: THREE.Group;
  model: Model;
  born: number;
  /** When it last started talking. It stops after a while, and a poke makes it repeat itself. */
  said: number;
  y: number;
  v: number;
  scale: number;
  scaleV: number;
  squash: number;
  squashV: number;
}

export class Stage {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(LENS, 1, 0.05, 30);
  /** Moved to wherever the player stands when a headset session starts. */
  readonly world = new THREE.Group();
  readonly stage = new THREE.Group();
  readonly panel = new Panel();
  readonly bubble = new Bubble();
  /** What is under the tree, one per spot. Null where somebody already took it. */
  boxes: (Package | null)[] = SPOTS.map(() => null);
  /** The one floating in front of you. */
  chosen: Package | null = null;
  gift: LiveGift | null = null;
  /** Set by the XR code while somebody holds the gift. */
  held = false;
  time = 0;
  /** Phones in AR see a tall narrow slice: stack things instead of placing them side by side. */
  narrow = false;

  /** A wrapped thing was touched. -1 is the one floating in front of you. */
  onBox: (index: number) => void = () => {};
  onFrame: (frame: XRFrame | undefined) => void = () => {};
  /** How loud the music should be: 1 is normal, 0 is the pause before the joke. */
  onMood: (level: number) => void = () => {};

  private room = buildRoom();
  private tree = buildTree();
  private sparks = new Sparks();
  private snow = new Sparks(260, ['#ffffff', '#dfe9ff', '#f4f8ff'].map((c) => new THREE.Color(c)));
  readonly secrets = new Secrets({
    room: this.room,
    tree: this.tree,
    world: this.world,
    say: (text, at, seconds) => this.murmur(text, at, seconds),
    gold: (p, ...rest) => this.sparks.emit(p, ...rest),
    snow: (p, ...rest) => this.snow.emit(p, ...rest),
    hop: (power) => {
      this.tree.shove(-power * 1.3);
      this.boxes.forEach((b) => b?.jump(power * (0.7 + Math.random() * 0.6)));
    },
  });
  private talk = new Bubble(0.95);
  private talkUntil = 0;
  private label = new Bubble(0.3);
  private labelled: number | Secret | null = null;
  private aimed: Secret | null = null;
  private night = new THREE.Color('#1b0d08');
  private at: 'tree' | 'center' = 'tree';
  private wisp: { start: number; last: THREE.Vector3 } | null = null;
  private trailFade = 0;
  private nextJiggle = 6;
  private confetti = new Confetti();
  private halo: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private waits: { at: number; ok: () => void; no: (e: Error) => void }[] = [];
  private last = 0;
  // the page covers part of the canvas: keep the action centered in what is left
  private inset = { right: 0, bottom: 0, top: 0 };
  private shift = { x: 0, y: 0, dist: 5, focus: new THREE.Vector3(0, 1.05, -2) };
  private look = { yaw: 0, pitch: 0, toYaw: 0, toPitch: 0 };
  private spin = 0;
  private tilt = 0;
  private dragging = false;
  /** Feet, for phones and computers. */
  readonly walker = new Walker();
  private strolling = 0;
  private pose = { at: new THREE.Vector3(), turn: new THREE.Quaternion() };
  /** A present somebody carries around on a screen: which one, how far away, and where the finger is. */
  private carried: { i: number; distance: number; x: number; y: number; up: boolean } | null = null;
  /** A headset session is running and knows where the player stands. */
  private placed = false;
  private hush = false;
  private tmp = new THREE.Vector3();
  private size = new THREE.Vector2();
  private size3 = new THREE.Vector3();
  private q = new THREE.Quaternion();
  private q2 = new THREE.Quaternion();
  private ray = new THREE.Raycaster();

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.xr.enabled = true;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.42;
    pmrem.dispose();
    this.scene.background = this.night;

    const sky = new THREE.HemisphereLight('#ffe9cf', '#7a3a20', 0.8);
    const key = new THREE.DirectionalLight('#ffe2b8', 2);
    key.position.set(-1.8, 2.9, 2.2);
    key.target.position.copy(CENTER);
    this.world.add(this.room.group, this.tree.group, this.tree.trail, this.sparks.glow.points, this.snow.glow.points, this.label.mesh, this.talk.mesh, this.stage, sky, key, key.target);

    this.halo = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.15),
      new THREE.MeshBasicMaterial({
        map: glow(),
        ...LIGHT,
        toneMapped: false,
      }),
    );
    this.halo.visible = false;
    this.halo.position.z = -0.35;
    this.halo.renderOrder = -1;
    this.stage.position.copy(CENTER);
    this.stage.add(this.halo, this.bubble.mesh, this.panel.mesh, this.confetti.mesh);
    this.scene.add(this.world);

    this.pointer(canvas);
    this.resize();
    addEventListener('resize', () => this.resize());
    this.renderer.setAnimationLoop((ms, frame) => this.tick(ms, frame));
  }

  // ——— what the app calls ———

  /** Anything still animating from the previous screen stops here. */
  cancel() {
    if (this.wisp) this.settleTree();
    const old = this.waits;
    this.waits = [];
    old.forEach((w) => w.no(new Cancelled()));
    this.onMood(1);
  }

  wait(seconds: number): Promise<void> {
    return new Promise((ok, no) => this.waits.push({ at: this.time + seconds, ok, no }));
  }

  /** Everybody under the tree, ready to be picked. */
  showTree() {
    this.clearGift();
    this.comeAlong();
    this.at = 'tree';
    if (this.chosen) this.drop(this.chosen);
    this.chosen = null;
    if (this.wisp) return;
    this.tree.grow(1);
    if (this.boxes.filter(Boolean).length <= SPOTS.length / 2) this.stock(0.05);
  }

  /** Fills the empty spots. Seconds between one present and the next. */
  private stock(gap: number) {
    let n = 0;
    SPOTS.forEach((spot, i) => {
      if (this.boxes[i]) return;
      const b = new Package(spot.shape, spot.paper);
      b.turn.setFromEuler(new THREE.Euler(...(spot.r ?? [0, 0, 0])));
      // how tall it stands once it leans
      const d = b.dims.clone().applyQuaternion(b.turn);
      b.home.set(spot.at[0], spot.at[1] || Math.abs(d.y) / 2 + 0.004, spot.at[2]);
      b.settle();
      b.delay = gap * n++;
      this.world.add(b.group);
      this.boxes[i] = b;
    });
  }

  private drop(b: Package) {
    this.world.remove(b.group);
    b.dispose();
  }

  /** It leaves the tree and floats over to you. */
  choose(i: number) {
    const b = this.boxes[i];
    if (!b) return;
    this.boxes[i] = null;
    this.chosen = b;
    this.comeAlong();
    this.bringCloser(b);
    b.speed = 4.2;
    b.jump(0.5);
    sfx.whoosh();
  }

  /** One present, straight in front of you, like it just came out of the mail. */
  present(shape: Shape, paper: Paper) {
    this.clearGift();
    if (this.chosen) this.drop(this.chosen);
    this.comeAlong();
    const b = new Package(shape, paper);
    this.chosen = b;
    this.bringCloser(b);
    b.group.position.copy(b.home).add(new THREE.Vector3(0, 0.75, 0));
    this.world.add(b.group);
  }
  surprise() {
    this.present(SHAPES[Math.floor(Math.random() * SHAPES.length)]!, PAPERS[Math.floor(Math.random() * PAPERS.length)]!);
  }

  private bringCloser(b: Package) {
    this.at = 'center';
    b.home.copy(this.stage.position).add(new THREE.Vector3(0, -0.1, 0));
    b.turn.setFromEuler(new THREE.Euler(0, this.stage.rotation.y + (b.shape === 'duck' || b.shape === 'cat' ? -0.35 : 0), 0));
    b.size = b.fit(WRAPPED);
    b.float = 1;
    b.hover = false;
    b.delay = 0;
  }

  /** The tree is in front of you, and nothing is being unwrapped. */
  get atTree() {
    return this.at === 'tree' && !this.gift;
  }

  /** Only the tree in the background and room for a gift in front. */
  empty() {
    this.clearGift();
    if (this.chosen) this.drop(this.chosen);
    this.chosen = null;
    this.comeAlong();
    this.at = 'center';
  }

  // ——— walking around and carrying presents ———

  /** Where the player's eyes are, in room coordinates. */
  eyes() {
    this.world.updateMatrixWorld();
    const at = this.world.worldToLocal(this.camera.getWorldPosition(new THREE.Vector3()));
    const f = this.camera.getWorldDirection(new THREE.Vector3());
    return { at, yaw: Math.atan2(-f.x, -f.z) - this.world.rotation.y };
  }

  /** In a headset you may have walked off: what happens next happens in front of you, wherever that is. */
  private comeAlong() {
    if (!this.placed) return;
    const { at, yaw } = this.eyes();
    const s = this.stage;
    const ahead = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const to = new THREE.Vector3();
    // not inside the tree, though
    let d = 1.15;
    do to.copy(at).addScaledVector(ahead, d);
    while (Math.hypot(to.x - TREE.x, to.z - TREE.z) < 0.84 && (d -= 0.05) > 0.6);
    to.y = s.position.y;
    const turned = Math.abs(Math.atan2(Math.sin(yaw - s.rotation.y), Math.cos(yaw - s.rotation.y)));
    if (to.distanceTo(s.position) < 0.45 && turned < 0.8) return;
    s.position.copy(to);
    s.rotation.y = yaw;
  }

  /** Follow the hand or the finger to this point of the room. */
  carry(i: number, to: THREE.Vector3) {
    const b = this.boxes[i];
    if (!b) return;
    b.home.copy(to);
    b.home.y = Math.max(this.standing(b), to.y);
    b.speed = 16;
  }
  /** Down it goes, wherever that is. */
  letGo(i: number) {
    const b = this.boxes[i];
    if (!b) return;
    b.home.y = this.standing(b);
    b.speed = 9;
    b.jump(0.6);
    sfx.plop();
  }
  private standing(b: Package) {
    return Math.abs(this.size3.copy(b.dims).applyQuaternion(b.turn).y) / 2 + 0.004;
  }

  /** First person, for phones and computers. Headsets walk on their own. */
  walk(on: boolean) {
    if (on) this.walker.start();
    else this.walker.stop();
    this.look.toYaw = this.look.toPitch = 0;
  }

  /** The sparks fly past you, the tree grows where they lead, and the presents pop up under it. */
  async intro() {
    this.trailFade = 0;
    if (calm.matches) return this.settleTree();
    this.boxes.forEach((b) => b && this.drop(b));
    this.boxes = SPOTS.map(() => null);
    this.tree.grow(0, true);
    this.wisp = { start: this.time + 0.35, last: this.tree.path.getPoint(0) };
    sfx.trail(TRAIL_SECONDS);
  }

  private settleTree() {
    this.wisp = null;
    this.tree.grow(1, true);
    this.stock(0);
  }

  clearGift() {
    if (this.gift) {
      this.stage.remove(this.gift.holder);
      disposeTree(this.gift.holder);
      this.gift = null;
    }
    this.held = false;
    this.spin = this.tilt = 0;
    this.bubble.hide();
    this.halo.visible = false;
  }

  /** The whole gag: the present shakes harder and harder, the paper flies, the gift springs out. */
  async open(giftId: string, o: Reveal) {
    const box = this.chosen!;
    box.hover = false;
    this.onMood(0.55);
    await this.wait(0.75);
    const steps = calm.matches ? 3 : o.rarity === 'legendary' ? 13 : 9;
    for (let i = 1; i <= steps; i++) {
      box.shake = calm.matches ? 0 : (i / steps) ** 1.6 * 1.5;
      if (i % 2) box.jump(0.35 + (i / steps) * 0.75);
      sfx.rattle(0.35 + (i / steps) * 0.65);
      await this.wait(0.2 - (i / steps) * 0.09);
    }
    // the pause is the joke
    box.shake = 0;
    this.onMood(0);
    await this.wait(0.42);
    box.blowLid();
    sfx.rip();
    sfx.pop();
    this.confetti.burst(this.tmp.set(0, 0, 0), o.rarity === 'legendary');
    this.reveal(giftId, o);
    sfx.boing();
    if (o.rarity === 'legendary') sfx.fanfare();
    else if (o.rarity === 'rare') sfx.sparkle();
    await this.wait(0.75);
    this.onMood(1);
    box.size = 0;
  }

  /** Puts a gift on stage without the box. */
  reveal(giftId: string, o: Reveal) {
    this.clearGift();
    const model = sculpt(giftId, { initial: o.initial, poster: o.poster });
    model.tick?.(1);
    const bounds = new THREE.Box3().setFromObject(model.root);
    const dim = bounds.getSize(new THREE.Vector3());
    const k = GIFT_SIZE / Math.max(dim.x * 0.92, dim.y, dim.z * 0.8);
    model.root.position.copy(bounds.getCenter(new THREE.Vector3())).multiplyScalar(-k);
    model.root.scale.setScalar(k);
    const turn = new THREE.Group();
    turn.add(model.root);
    const holder = new THREE.Group();
    holder.add(turn);
    holder.position.y = -0.2;
    this.stage.add(holder);
    this.gift = { holder, turn, model, born: this.time, said: this.time, y: -0.2, v: 3.4, scale: 0.05, scaleV: 0, squash: 0, squashV: 5 };
    this.bubble.say(o.quote);
    this.bubble.grow(0.001);
    this.at = 'center';
    const legendary = o.rarity === 'legendary';
    this.halo.visible = o.rarity !== 'common';
    this.halo.material.color.set(legendary ? '#ffb52e' : '#b48cff');
    this.halo.material.opacity = legendary ? 0.85 : 0.5;
  }

  party() {
    this.confetti.burst(this.tmp.set(0, 0.05, 0));
  }

  /** It said its line and went silent. */
  private get quiet() {
    return !!this.gift && this.time - this.gift.said > TALK;
  }

  poke() {
    if (!this.gift) return;
    this.gift.squashV += 5;
    if (this.quiet) this.gift.said = this.time - 0.5;
    sfx.poke();
  }

  /** How many pixels of the canvas the page covers. */
  setInset(right: number, bottom: number, top = 0) {
    this.inset = { right, bottom, top };
  }

  showPanel(spec: PanelSpec | null) {
    this.panel.show(spec);
    this.placePanel();
  }

  /** Passthrough shows the player's own room instead of ours. */
  setPassthrough(on: boolean) {
    this.room.setWalls(!on);
    this.scene.background = on ? null : this.night;
    this.room.behind.visible = !on;
  }

  placePanel() {
    const m = this.panel.mesh;
    const h = this.panel.height;
    if (this.panel.spec?.place === 'tree') {
      // well to the left: it hides neither a present nor the socks, which somebody is about to touch
      if (this.narrow) m.position.set(0, 0.62 + h / 2, -0.4);
      else m.position.set(-1.06, Math.max(0.05, h / 2 - 0.25), 0.32);
      m.rotation.set(0, this.narrow ? 0 : 0.82, 0);
    } else if (this.narrow) {
      m.position.set(0, -0.3 - h / 2, 0.12);
      m.rotation.set(-0.35, 0, 0);
    } else {
      m.position.set(0.66, Math.max(0, h / 2 - 0.42), 0.16);
      m.rotation.set(0, -0.5, 0);
    }
  }

  /** The headset decided where you stand: what floats in front of you goes there too. */
  settleIn() {
    this.placed = true;
    if (this.chosen) this.bringCloser(this.chosen);
    this.placePanel();
  }

  /** The headset changes the camera's lens and where the world is. Put ours back. */
  afterXR() {
    this.placed = false;
    this.camera.fov = LENS;
    this.camera.zoom = 1;
    this.narrow = false;
    this.world.position.set(0, 0, 0);
    this.world.rotation.set(0, 0, 0);
    this.stage.position.copy(CENTER);
    this.stage.rotation.set(0, 0, 0);
    this.setPassthrough(false);
    this.room.behind.visible = false;
    if (this.chosen) this.bringCloser(this.chosen);
    this.resize();
  }

  // ——— frame loop ———

  private tick(ms: number, frame?: XRFrame) {
    const now = ms / 1000;
    const dt = Math.min(0.05, Math.max(0, now - this.last));
    this.last = now;
    this.time += dt;
    const t = this.time;

    const due = this.waits.filter((w) => w.at <= t);
    if (due.length) {
      this.waits = this.waits.filter((w) => w.at > t);
      due.forEach((w) => w.ok());
    }
    this.onFrame(frame);
    view.time.value = t;
    view.height.value = this.renderer.getDrawingBufferSize(this.size).y;
    this.room.update(t, dt);
    if (!calm.matches && Math.random() < dt * 7) this.sparks.emit(this.room.hearth, 1, 0.14, 0.16, 1.9, 0.022);
    this.secrets.update(t, dt);
    this.tree.update(t, dt);
    // what hangs in the branches steps aside while something is being unwrapped
    SPOTS.forEach((spot, i) => {
      const b = this.boxes[i];
      if (b && spot.at[1]) b.size = this.at === 'tree' ? 1 : 0;
    });
    this.updateTrail(t, dt);
    if (this.carried?.up) this.carryAlong();
    for (const b of this.boxes) b?.update(t, dt);
    if (this.chosen) {
      const g = this.chosen.group.position;
      if (!calm.matches && g.distanceTo(this.chosen.home) > 0.08 && this.chosen.speed < 9) this.sparks.emit(g, 2, 0.08, 0.1, 1, 0.04);
      this.chosen.update(t, dt);
    }
    if (this.at === 'tree' && t > this.nextJiggle && !calm.matches) {
      // something in there wants to be picked
      this.nextJiggle = t + 1.4 + Math.random() * 2.2;
      this.boxes[Math.floor(Math.random() * this.boxes.length)]?.jump(0.7);
    }
    this.updateLabel();
    this.sparks.update(dt);
    this.snow.update(dt);
    this.confetti.update(dt);
    this.updateGift(t, dt);
    if (!this.renderer.xr.isPresenting) this.updateCamera(t, dt);
    this.renderer.render(this.scene, this.camera);
  }

  private updateTrail(t: number, dt: number) {
    const w = this.wisp;
    if (!w) {
      if (this.trailFade > 0) {
        this.trailFade = Math.max(0, this.trailFade - dt * 0.16);
        this.tree.light(1, this.trailFade);
      }
      return;
    }
    const k = THREE.MathUtils.clamp((t - w.start) / TRAIL_SECONDS, 0, 1);
    const u = k * k * (3 - 2 * k);
    const p = this.tree.path.getPoint(u);
    const far = p.distanceTo(w.last);
    for (let d = 0; d < far; d += 0.02) this.sparks.emit(this.tmp.copy(w.last).lerp(p, d / far), 1, 0.028, 0.09, 1.7, 0.06);
    if (k > 0) this.sparks.emit(p, 2, 0.012, 0.05, 0.22, 0.17);
    w.last.copy(p);
    this.trailFade = 1;
    this.tree.light(u, 1);
    if (u > 0.5) this.tree.grow(1);
    if (k === 1) {
      this.wisp = null;
      this.sparks.emit(this.tree.star, 70, 0.05, 0.6, 1.6, 0.07);
      sfx.sparkle();
      this.stock(0.07);
      for (let i = 0; i < 8; i++) void this.wait(0.1 + i * 0.14).then(sfx.plop, () => {});
    }
  }

  /** Something in the room has an opinion. */
  private murmur(text: string, at: V3, seconds = 3.2) {
    this.talk.say(text);
    this.talk.mesh.position.set(...at);
    // keep it inside the picture, and in front of the furniture
    this.talk.mesh.position.z += 0.25;
    this.talk.mesh.position.y += this.talk.height / 2;
    this.talkUntil = this.time + seconds;
  }

  /** Slides a bubble sideways until the part of the screen that is free shows all of it. */
  private keepInside(b: Bubble) {
    const x = (dx: number) => this.tmp.copy(b.mesh.position).setX(b.mesh.position.x + dx).project(this.camera).x;
    const mid = x(0);
    const perMeter = x(0.1) * 10 - mid * 10;
    const half = (b.width / 2) * perMeter + 0.02;
    const right = 1 - (2 * this.inset.right) / innerWidth - half;
    const to = Math.max(-1 + half, Math.min(right, mid));
    b.mesh.position.x += (to - mid) / perMeter;
  }

  private faceViewer(m: THREE.Object3D) {
    m.quaternion.copy(this.camera.getWorldQuaternion(this.q)).premultiply(this.world.getWorldQuaternion(this.q2).invert());
  }

  /** The name tag over whatever you are pointing at. */
  private updateLabel() {
    if (this.talk.mesh.visible) {
      const left = this.talkUntil - this.time;
      if (left <= 0) this.talk.hide();
      else {
        const k = Math.min(1, (3.2 - left) * 7, left * 7);
        this.talk.grow(Math.max(0.001, Math.max(k, 0)) * (left > 3.05 ? 1.1 : 1));
        this.faceViewer(this.talk.mesh);
        if (!this.renderer.xr.isPresenting) this.keepInside(this.talk);
      }
    }
    const i = this.at === 'tree' ? this.boxes.findIndex((b) => b?.hover) : -1;
    const b = this.boxes[i];
    // a warning stops being a warning once you ignored it
    const secret = !b && this.aimed && !this.talk.mesh.visible && !this.secrets.found.has(this.aimed) ? this.aimed : null;
    const what = b ? i : secret;
    if (what === null) {
      if (this.labelled !== null) this.label.hide();
      this.labelled = null;
      return;
    }
    if (this.labelled !== what) {
      this.labelled = what;
      this.label.say(b ? SHAPE_NAME[b.shape] : SECRET_NAME[secret!]);
    }
    const m = this.label.mesh;
    if (b) {
      m.position.copy(b.group.position);
      m.position.y += b.dims.y * 0.55 + this.label.height / 2 + 0.05;
      m.position.z = Math.max(m.position.z + 0.16, -1.55);
    } else {
      m.position.set(...this.secrets.where(secret!));
      m.position.z += 0.2;
    }
    this.label.grow(b ? 1 : 1.7);
    this.faceViewer(m);
  }

  private updateGift(t: number, dt: number) {
    const g = this.gift;
    if (!g) return;
    const age = t - g.born;
    g.model.tick?.(age);
    // springs, in small steps so a slow frame cannot blow them up
    const n = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      g.v += (-g.y * 95 - g.v * 6.5) * h;
      g.y += g.v * h;
      g.scaleV += ((1 - g.scale) * 130 - g.scaleV * 8.5) * h;
      g.scale += g.scaleV * h;
      g.squashV += (-g.squash * 260 - g.squashV * 9) * h;
      g.squash += g.squashV * h;
    }
    if (!this.held) {
      this.tmp.set(0, g.y + Math.sin(t * 1.6) * 0.012, 0);
      g.holder.position.lerp(this.tmp, Math.min(1, dt * (age < 1.5 ? 60 : 8)));
      g.holder.quaternion.slerp(UPRIGHT, Math.min(1, dt * 3));
      // sways so you always see its face, with one full twirl on the way out
      const twirl = calm.matches ? 0 : Math.PI * 2 * Math.exp(-age * 2.6);
      g.turn.rotation.y = this.spin + twirl + Math.sin(age * 0.8) * 0.42;
      g.turn.rotation.x = this.tilt;
      if (!this.dragging) {
        const front = Math.round(this.spin / (Math.PI * 2)) * Math.PI * 2;
        this.spin += (front - this.spin) * Math.min(1, dt * 0.9);
        this.tilt -= this.tilt * Math.min(1, dt * 2);
      }
    }
    const s = Math.max(0.01, g.scale);
    g.holder.scale.set(s * (1 - g.squash * 0.5), s * (1 + g.squash), s * (1 - g.squash * 0.5));

    if (this.bubble.mesh.visible) {
      const said = t - g.said;
      const pop = THREE.MathUtils.clamp(Math.min((said - 0.55) * 5, (TALK - said) * 4), 0.001, 1);
      const hush = this.hush && !this.renderer.xr.isPresenting;
      this.bubble.grow(hush ? 0.001 : pop * (1 + Math.sin(pop * Math.PI) * 0.25));
      const half = this.bubble.mesh.scale.y / 2;
      this.bubble.mesh.position.set(0, GIFT_SIZE / 2 + 0.06 + half + Math.sin(t * 1.6) * 0.008, 0.1);
    }
    this.halo.rotation.z = t * 0.25;
  }

  private updateCamera(t: number, dt: number) {
    const cam = this.camera;
    const w = innerWidth;
    const h = innerHeight;
    const freeW = Math.max(120, w - this.inset.right);
    const bar = 66 + this.inset.top; // the buttons along the top, and the music player
    const freeH = Math.max(120, h - this.inset.bottom - bar);
    // frame either the open gift with its bubble, or the whole tree
    const tree = this.at === 'tree';
    // behind a long form there is only room for the gift itself
    this.hush = freeH < 250;
    const say = this.hush || this.quiet ? 0 : this.bubble.height + 0.08;
    const needW = tree ? (freeW > freeH ? 2.7 : 1.95) : this.gift ? 0.64 : 0.75;
    const needH = tree ? 2.62 : this.gift ? GIFT_SIZE + say + 0.14 : 0.66;
    const focusTo = tree ? this.tmp.set(0, 0.98, -1.9) : this.tmp.copy(CENTER).add(new THREE.Vector3(0, this.gift ? say / 2 : -0.1, 0));
    const tan = Math.tan(THREE.MathUtils.degToRad(LENS / 2));
    const fit = Math.max(needH / (2 * tan * (freeH / h)), needW / (2 * tan * (freeW / w) * (w / h)));
    const dist = THREE.MathUtils.clamp(fit, 1.15, 6.8);
    const k = 1 - Math.exp(-dt * 4);
    const s = this.shift;
    s.x += (this.inset.right / 2 - s.x) * k;
    s.y += ((this.inset.bottom - bar) / 2 - s.y) * k;
    s.dist += (dist - s.dist) * k;
    s.focus.lerp(focusTo, k);
    const l = this.look;
    l.yaw += (l.toYaw - l.yaw) * k;
    l.pitch += (l.toPitch - l.pitch) * k;
    if (!tree) l.toYaw = l.toPitch = 0;
    const yaw = calm.matches ? 0 : Math.sin(t * 0.35) * 0.02;
    // dragging walks along the room: the far wall has things you should not touch
    const focus = this.tmp.copy(s.focus);
    focus.x += l.yaw;
    cam.position.set(focus.x - l.yaw * 0.35 + Math.sin(yaw) * s.dist, focus.y + 0.1 + (s.dist - 1.15) * 0.05 + Math.sin(l.pitch) * s.dist, focus.z + Math.cos(yaw) * s.dist);
    cam.lookAt(focus);
    this.stroll(dt, w, h);
  }

  /** Blends between the framed picture and the eyes of somebody walking in it. */
  private stroll(dt: number, w: number, h: number) {
    const cam = this.camera;
    const { walker, shift: s } = this;
    const to = walker.on ? 1 : 0;
    this.strolling = calm.matches ? to : THREE.MathUtils.clamp(this.strolling + Math.sign(to - this.strolling) * dt * 1.25, 0, 1);
    if (Math.abs(to - this.strolling) < dt) this.strolling = to;
    if (walker.on) walker.update(dt);
    const m = THREE.MathUtils.smoothstep(this.strolling, 0, 1);
    if (m > 0) {
      this.pose.at.set(walker.x, 1.5, walker.z);
      this.pose.turn.setFromEuler(new THREE.Euler(walker.pitch, walker.yaw, 0, 'YXZ'));
      cam.position.lerp(this.pose.at, m);
      cam.quaternion.slerp(this.pose.turn, m);
    }
    // eyes see wider than a picture frame
    cam.fov = LENS + ((h > w ? 72 : 58) - LENS) * m;
    // the door is behind whoever stands in the room, and in the way of whoever looks in from outside
    this.room.behind.visible = m > 0 && cam.position.z < 2;
    cam.setViewOffset(w, h, s.x * (1 - m), s.y * (1 - m), w, h);
  }

  private carryAlong() {
    const c = this.carried!;
    if (this.at !== 'tree' || !this.boxes[c.i]) return;
    this.aimAt(c.x, c.y);
    const p = this.ray.ray.at(c.distance, new THREE.Vector3());
    p.x = THREE.MathUtils.clamp(p.x, -2.55, 2.55);
    p.y = Math.min(p.y, 2.5);
    p.z = THREE.MathUtils.clamp(p.z, -3.1, 2);
    this.carry(c.i, p);
  }

  private resize() {
    if (this.renderer.xr.isPresenting) return;
    this.renderer.setSize(innerWidth, innerHeight, false);
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
  }

  // ——— touch and mouse ———

  private pointer(el: HTMLCanvasElement) {
    let x = 0;
    let y = 0;
    let moved = 0;
    // one finger at a time, but not always the first one: another may be on the thumbstick
    let finger: number | null = null;
    el.addEventListener('pointerdown', (e) => {
      if (finger !== null) return;
      finger = e.pointerId;
      el.setPointerCapture(e.pointerId);
      this.dragging = true;
      [x, y, moved] = [e.clientX, e.clientY, 0];
      if (!this.atTree) return;
      this.aimAt(x, y);
      const hit = this.cast(this.ray);
      if (hit && typeof hit.what === 'number') this.carried = { i: hit.what, distance: hit.distance, x, y, up: false };
    });
    el.addEventListener('pointermove', (e) => {
      if (this.dragging) {
        if (e.pointerId !== finger) return;
        const dx = e.clientX - x;
        const dy = e.clientY - y;
        moved += Math.abs(dx) + Math.abs(dy);
        [x, y] = [e.clientX, e.clientY];
        if (this.carried) {
          this.carried.x = x;
          this.carried.y = y;
          if (moved > 10 && !this.carried.up) {
            this.carried.up = true;
            el.style.cursor = 'grabbing';
            sfx.poke();
          }
        } else if (this.gift) {
          this.spin += dx * 0.011;
          this.tilt = THREE.MathUtils.clamp(this.tilt + dy * 0.008, -0.9, 0.9);
        } else if (this.walker.on) {
          const k = 2.4 / Math.max(innerHeight, 500);
          this.walker.turn(dx * k, dy * k);
        } else {
          // as far as the fingers went, at the distance of the tree
          const meters = (2 * Math.tan(THREE.MathUtils.degToRad(LENS / 2)) * (this.shift.dist + 0.8)) / innerHeight;
          this.look.toYaw = THREE.MathUtils.clamp(this.look.toYaw - dx * meters, -2, 2);
          this.look.toPitch = THREE.MathUtils.clamp(this.look.toPitch + dy * 0.003, -0.08, 0.4);
        }
      } else if (e.pointerType === 'mouse') {
        const hit = this.pick(e);
        this.point((i) => hit === i);
        el.style.cursor = hit === null ? 'grab' : 'pointer';
      }
    });
    const up = (e: PointerEvent) => {
      if (e.pointerId !== finger) return;
      finger = null;
      this.dragging = false;
      const c = this.carried;
      this.carried = null;
      if (c?.up) {
        el.style.cursor = '';
        return this.letGo(c.i);
      }
      if (e.type === 'pointercancel' || moved > 10) return;
      const hit = this.pick(e);
      if (hit !== null) this.touch(hit);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener(
      'wheel',
      (e) => {
        if (!this.walker.on) return;
        e.preventDefault();
        this.walker.roll(-Math.sign(e.deltaY) * 0.3);
      },
      { passive: false },
    );
  }

  /** A tap, a trigger or a pinch landed on this. */
  touch(what: Target) {
    if (what === 'gift') this.poke();
    else if (typeof what === 'number') this.onBox(what);
    else this.secrets.touch(what);
  }

  private pick(e: PointerEvent): Target | null {
    this.aimAt(e.clientX, e.clientY);
    return this.cast(this.ray)?.what ?? null;
  }

  private aimAt(x: number, y: number) {
    this.ray.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), this.camera);
  }

  /** Marks what is being pointed at. */
  point(on: (what: Target) => boolean) {
    this.aimed = SECRETS.find(on) ?? null;
    this.boxes.forEach((b, i) => {
      if (b) b.hover = on(i);
    });
    if (this.chosen) this.chosen.hover = on(-1) && !this.gift;
  }

  /** What does this ray hit? Shared by touch, mouse, controllers and hands. */
  cast(ray: THREE.Raycaster): { what: Target; distance: number } | null {
    const hits: { what: Target; distance: number }[] = [];
    if (this.gift) {
      const center = this.gift.holder.getWorldPosition(this.tmp);
      const p = ray.ray.intersectSphere(new THREE.Sphere(center, GIFT_SIZE * 0.52), new THREE.Vector3());
      if (p) hits.push({ what: 'gift', distance: p.distanceTo(ray.ray.origin) });
    } else {
      const list: [Package | null, number][] = this.at === 'tree' ? this.boxes.map((b, i) => [b, i]) : [[this.chosen, -1]];
      for (const [b, what] of list) {
        const hit = b && b.size > 0 && !b.open ? ray.intersectObject(b.hit, false)[0] : undefined;
        if (hit) hits.push({ what, distance: hit.distance });
      }
    }
    // on a screen the room is only the background of an open gift
    if (this.at === 'tree' || this.renderer.xr.isPresenting) {
      const secret = this.secrets.cast(ray);
      if (secret) hits.push(secret);
    }
    return hits.sort((a, b) => a.distance - b.distance)[0] ?? null;
  }
}

/** Soft starry light behind the rare ones. A sprite, because a headset cannot afford bloom. */
function glow() {
  const S = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = S;
  const c = canvas.getContext('2d')!;
  c.translate(S / 2, S / 2);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, S / 2);
  g.addColorStop(0, 'rgba(255,255,255,0.75)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  for (let i = 0; i < 12; i++) {
    c.rotate(Math.PI / 6);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(-22, -S / 2);
    c.lineTo(22, -S / 2);
    c.fill();
  }
  c.globalAlpha = 0.5;
  c.fillRect(-S / 2, -S / 2, S, S);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
