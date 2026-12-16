// Headset sessions: passthrough AR first, the workshop in VR as a fallback.
import * as THREE from 'three';
import { sfx } from '../audio';
import { Kit } from '../scene/kit';
import type { Stage, Target } from '../scene/Stage';
import { step } from '../scene/walk';

/** A press longer than this picks a present up instead of opening it. */
const HOLD = 0.32;

export type XRMode = 'immersive-ar' | 'immersive-vr';

export async function supportedModes(): Promise<XRMode[]> {
  const xr = navigator.xr;
  if (!xr) return [];
  const modes: XRMode[] = ['immersive-ar', 'immersive-vr'];
  const ok = await Promise.all(modes.map((m) => xr.isSessionSupported(m).catch(() => false)));
  return modes.filter((_, i) => ok[i]);
}

interface Hand {
  target: THREE.XRTargetRaySpace;
  line: THREE.Mesh;
  dot: THREE.Mesh;
  mitten: THREE.Group;
  source: XRInputSource | null;
  /** Where the gift sits relative to this hand, while holding it. */
  grab: THREE.Matrix4 | null;
  button: string | null;
  what: Target | null;
  /** A wrapped present under the trigger: opened by a short press, carried by a long one or by the grip. */
  lift: { i: number; since: number; up: boolean } | null;
  /** Holding on to nothing pulls you through the room, like a rope. The last place the hand was. */
  rope: THREE.Vector3 | null;
}

export class XRPlay {
  active: XRMode | null = null;
  onButton: (id: string) => void = () => {};
  onChange: (mode: XRMode | null) => void = () => {};
  /** The world is where the player is. Time to bring in the tree. */
  onPlaced: () => void = () => {};
  private hands: Hand[] = [];
  private placed = false;
  private floor = true;
  private last = 0;
  /** The turning stick has to come back to the middle before it turns again. */
  private turned = false;
  private v = new THREE.Vector3();
  private ray = new THREE.Raycaster();
  private m = new THREE.Matrix4();
  private scale = new THREE.Vector3();

  constructor(private stage: Stage) {
    const xr = stage.renderer.xr;
    for (const i of [0, 1]) {
      const target = xr.getController(i);
      const line = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0012, 0.003, 1, 8).rotateX(-Math.PI / 2).translate(0, 0, -0.5),
        new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, toneMapped: false }),
      );
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.009, 12, 8),
        new THREE.MeshBasicMaterial({ color: '#ffd15c', toneMapped: false }),
      );
      target.add(line);
      const grip = xr.getControllerGrip(i);
      const mitten = buildMitten(i);
      grip.add(mitten);
      dot.visible = line.visible = mitten.visible = false;
      stage.scene.add(target, grip, dot);
      const hand: Hand = { target, line, dot, mitten, source: null, grab: null, button: null, what: null, lift: null, rope: null };
      target.addEventListener('connected', (e) => {
        hand.source = e.data;
        // a phone in AR "points" with the screen: no laser there
        line.visible = e.data.targetRayMode === 'tracked-pointer';
        mitten.visible = line.visible && this.active === 'immersive-vr';
      });
      target.addEventListener('disconnected', () => {
        hand.source = hand.button = hand.what = null;
        line.visible = dot.visible = mitten.visible = false;
        this.release(hand);
      });
      target.addEventListener('selectstart', () => this.press(hand));
      target.addEventListener('selectend', () => this.release(hand));
      target.addEventListener('squeezestart', () => this.squeeze(hand));
      target.addEventListener('squeezeend', () => this.release(hand));
      this.hands.push(hand);
    }
  }

  /** Must be called straight from a click: the browser only opens a session from a user gesture. */
  enter(mode: XRMode): Promise<void> {
    // hit-test and anchors are not requested: nothing here uses them, and asking would show the player
    // an extra "spatial data" permission.
    const ask = (space: 'local-floor' | 'local') =>
      navigator
        .xr!.requestSession(mode, { requiredFeatures: [space], optionalFeatures: ['hand-tracking'] })
        .then((session) => ({ session, space }));
    return ask('local-floor')
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === 'NotSupportedError') return ask('local');
        throw e;
      })
      .then(async ({ session, space }) => {
        this.floor = space === 'local-floor';
        this.placed = false;
        this.active = mode;
        const { renderer, camera } = this.stage;
        session.addEventListener('end', () => {
          this.active = null;
          this.hands.forEach((h) => this.release(h));
          this.stage.afterXR();
          this.onChange(null);
        });
        camera.clearViewOffset();
        this.stage.setPassthrough(mode === 'immersive-ar');
        renderer.xr.setReferenceSpaceType(space);
        renderer.xr.setFoveation(1);
        await renderer.xr.setSession(session);
        this.onChange(mode);
      });
  }

  exit() {
    void this.stage.renderer.xr
      .getSession()
      ?.end()
      .catch(() => {});
  }

  update(frame: XRFrame | undefined) {
    if (!this.active || !frame) return;
    if (!this.placed) this.place(frame);
    const dt = Math.min(0.05, Math.max(0, this.stage.time - this.last));
    this.last = this.stage.time;
    this.sticks(dt);
    for (const h of this.hands) if (h.source) this.point(h);
    const button = this.hands.find((h) => h.button)?.button ?? null;
    if (this.stage.panel.hover(button)) {
      sfx.hover();
      this.hands.filter((h) => h.button).forEach((h) => this.pulse(h, 0.2, 15));
    }
    this.stage.point((i) => this.hands.some((h) => h.what === i));
  }

  /** Thumbsticks: one walks, the other turns. A lonely controller does both. */
  private sticks(dt: number) {
    const pads = this.hands.flatMap((h) => {
      const a = h.source?.gamepad?.axes;
      return a && a.length >= 4 ? [{ side: h.source!.handedness, x: a[2]!, y: a[3]! }] : [];
    });
    if (!pads.length) return;
    const dead = (v: number) => (Math.abs(v) < 0.18 ? 0 : v);
    let x = 0;
    let y = 0;
    let turn = 0;
    for (const p of pads) {
      y += dead(p.y);
      if (p.side === 'right' || pads.length === 1) turn = p.x;
      else x += dead(p.x);
    }
    if (Math.abs(turn) < 0.4) this.turned = false;
    else if (Math.abs(turn) > 0.7 && !this.turned) {
      this.turned = true;
      this.turnAround(Math.sign(turn) * (Math.PI / 6));
    }
    if (!x && !y) return;
    const { yaw } = this.stage.eyes();
    const k = (1.5 * dt) / Math.max(1, Math.hypot(x, y));
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    this.walk(x * k * c + y * k * s, -x * k * s + y * k * c);
  }

  /** Moves the player by moving the room the other way. Meters, in room coordinates. */
  private walk(dx: number, dz: number) {
    const { at } = this.stage.eyes();
    const to = step(at, dx, dz, this.active === 'immersive-vr');
    const { world } = this.stage;
    world.position.sub(this.v.set(to.x - at.x, 0, to.z - at.z).applyAxisAngle(THREE.Object3D.DEFAULT_UP, world.rotation.y));
    world.updateMatrixWorld();
  }

  /** In steps, because smooth turning makes people seasick. */
  private turnAround(angle: number) {
    const { world, camera } = this.stage;
    const head = camera.getWorldPosition(new THREE.Vector3()).setY(world.position.y);
    world.position.sub(head).applyAxisAngle(THREE.Object3D.DEFAULT_UP, angle).add(head);
    world.rotation.y += angle;
    world.updateMatrixWorld();
  }

  /** Put the party right in front of wherever the player is, sitting or standing. */
  private place(frame: XRFrame) {
    const space = this.stage.renderer.xr.getReferenceSpace();
    const pose = space && frame.getViewerPose(space);
    if (!pose) return;
    const { position: p, orientation: o } = pose.transform;
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(new THREE.Quaternion(o.x, o.y, o.z, o.w));
    const yaw = Math.atan2(-f.x, -f.z);
    const ground = this.floor ? 0 : p.y - 1.45;
    const { world, stage } = this.stage;
    world.rotation.set(0, yaw, 0);
    // in room coordinates the player stands at z = -0.2: gifts float 1.15 m ahead, the tree stands 2 m ahead
    world.position.set(0, 0, 0.2).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
    world.position.add(new THREE.Vector3(p.x, ground, p.z));
    stage.position.y = Math.max(1.02, p.y - ground - 0.34);
    const lens = pose.views[0]?.projectionMatrix;
    this.stage.narrow = pose.views.length === 1 && !!lens && lens[0]! > lens[5]!;
    this.stage.settleIn();
    this.placed = true;
    this.onPlaced();
  }

  private aim(h: Hand): { button: string | null; what: Target | null; distance: number } | null {
    h.target.updateMatrixWorld();
    this.m.extractRotation(h.target.matrixWorld);
    this.ray.ray.origin.setFromMatrixPosition(h.target.matrixWorld);
    this.ray.ray.direction.set(0, 0, -1).applyMatrix4(this.m);
    const board = this.stage.panel.mesh;
    const panel = board.visible ? this.ray.intersectObject(board, false)[0] : undefined;
    const thing = this.stage.cast(this.ray);
    if (panel) {
      const button = this.stage.panel.at(panel.uv!);
      // a wobbling box can poke in front of the panel for a moment: the button you point at still wins
      const reach = button ? 0.35 : 0;
      if (!thing || panel.distance < thing.distance + reach) return { button, what: null, distance: panel.distance };
    }
    return thing && { button: null, ...thing };
  }

  private point(h: Hand) {
    if (h.grab) {
      // follow the hand, in the stage's own coordinates
      const g = this.stage.gift;
      if (!g) return this.release(h);
      h.target.updateMatrixWorld();
      this.m.copy(this.stage.stage.matrixWorld).invert().multiply(h.target.matrixWorld).multiply(h.grab);
      this.m.decompose(g.holder.position, g.holder.quaternion, this.scale);
      h.dot.visible = false;
      return;
    }
    if (h.lift) {
      const l = h.lift;
      if (!this.stage.boxes[l.i] || !this.stage.atTree) h.lift = null;
      else if (!l.up && this.stage.time - l.since > HOLD) {
        l.up = true;
        this.pulse(h, 0.5, 30);
      }
      if (h.lift?.up) {
        // it hangs a little in front of the hand, like on a fishing rod
        h.target.updateMatrixWorld();
        this.v.set(0, 0, -0.32).applyMatrix4(h.target.matrixWorld);
        this.stage.carry(l.i, this.stage.world.worldToLocal(this.v));
        h.line.scale.z = 0.3;
        h.dot.visible = false;
        h.button = null;
        return;
      }
    }
    if (h.rope) {
      h.target.updateMatrixWorld();
      const { world } = this.stage;
      this.v.setFromMatrixPosition(h.target.matrixWorld);
      const pull = h.rope.clone().sub(this.v).setY(0).multiplyScalar(3).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -world.rotation.y);
      h.rope.copy(this.v);
      this.walk(pull.x, pull.z);
    }
    const hit = this.aim(h);
    h.button = hit?.button ?? null;
    h.what = hit?.what ?? null;
    h.line.scale.z = hit ? hit.distance : 1.6;
    h.dot.visible = !!hit && h.line.visible;
    if (hit) h.dot.position.copy(this.ray.ray.direction).multiplyScalar(hit.distance).add(this.ray.ray.origin);
  }

  private press(h: Hand) {
    const hit = this.aim(h);
    if (!hit) {
      if (h.line.visible) h.rope = new THREE.Vector3().setFromMatrixPosition(h.target.matrixWorld);
      return;
    }
    this.pulse(h, 0.6, 40);
    if (hit.button === 'xr-exit') this.exit();
    else if (hit.button) this.onButton(hit.button);
    else if (typeof hit.what === 'number' && hit.what >= 0 && h.line.visible) h.lift = { i: hit.what, since: this.stage.time, up: false };
    else if (hit.what !== 'gift') this.stage.touch(hit.what!);
    else if (!this.stage.held) {
      const g = this.stage.gift!;
      this.stage.touch('gift');
      g.holder.updateWorldMatrix(true, false);
      h.grab = h.target.matrixWorld.clone().invert().multiply(g.holder.matrixWorld);
      this.stage.held = true;
    }
  }

  /** The grip picks things up at once. */
  private squeeze(h: Hand) {
    const hit = this.aim(h);
    if (!hit || hit.what === 'gift') return this.press(h);
    if (typeof hit.what !== 'number' || hit.what < 0) return;
    this.pulse(h, 0.6, 40);
    h.lift = { i: hit.what, since: this.stage.time, up: true };
  }

  private release(h: Hand) {
    h.rope = null;
    if (h.lift) {
      const { i, up } = h.lift;
      h.lift = null;
      if (!this.active) return;
      if (up) this.stage.letGo(i);
      else this.stage.touch(i);
      return;
    }
    if (!h.grab) return;
    h.grab = null;
    this.stage.held = false;
  }

  /** Both controllers, for the big moment. */
  rumble(strength: number, ms: number) {
    this.hands.forEach((h) => this.pulse(h, strength, ms));
  }

  private pulse(h: Hand, strength: number, ms: number) {
    const pad = h.source?.gamepad as { hapticActuators?: { pulse?(s: number, ms: number): Promise<unknown> }[] } | undefined;
    void pad?.hapticActuators?.[0]?.pulse?.(strength, ms)?.catch(() => {});
  }
}

/** Your hands in VR. In passthrough you see your real ones. */
function buildMitten(i: number) {
  const k = new Kit();
  const side = i ? -1 : 1;
  k.ball(0.045, '#12804f', [0, 0, -0.02], { s: [0.85, 0.6, 1.25] });
  k.ball(0.02, '#12804f', [side * 0.04, 0.005, -0.015], { s: [1, 0.8, 1.5], r: [0, side * -0.5, 0] });
  k.cyl(0.036, 0.04, 0.035, '#ffffff', [0, 0, 0.045], { r: [Math.PI / 2, 0, 0] });
  return k.done();
}
