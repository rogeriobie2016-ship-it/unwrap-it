// Soft points of light: fairy lights, candle flames, sparks. One draw call per set, no bloom needed.
import * as THREE from 'three';

/** How tall the picture is, in pixels. Points need it to keep their size in meters. The stage updates it. */
export const view = { height: { value: 800 }, time: { value: 0 } };

/**
 * Adds light and leaves the alpha of the picture alone. Plain additive blending would also add alpha, and in
 * AR that paints a black disc over the real room around every candle.
 */
export const LIGHT = {
  blending: THREE.CustomBlending,
  blendSrc: THREE.SrcAlphaFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
  transparent: true,
  depthWrite: false,
} as const;

const vertexShader = /* glsl */ `
  attribute vec3 tint;
  attribute float size;
  attribute float phase;
  uniform float viewHeight;
  uniform float time;
  uniform float twinkle;
  varying vec3 vTint;
  varying float vCore;
  void main() {
    vCore = step(size, 0.3); // big ones are only a haze
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float beat = 1.0 - twinkle * (0.5 + 0.5 * sin(time * (1.4 + fract(phase) * 2.2) + phase * 6.283));
    vTint = tint * beat;
    float scale = length(modelMatrix[1].xyz);
    gl_PointSize = min(240.0, size * scale * projectionMatrix[1][1] * viewHeight * 0.5 / -mv.z);
  }
`;
const fragmentShader = /* glsl */ `
  varying vec3 vTint;
  varying float vCore;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    float halo = pow(1.0 - d, 2.4) * 0.55;
    float core = smoothstep(0.3, 0.1, d);
    vec3 c = vTint * halo + mix(vTint, vec3(1.0), 0.65) * core * vCore * step(0.001, dot(vTint, vec3(1.0)));
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`;

export class Glow {
  readonly points: THREE.Points;
  readonly position: Float32Array;
  readonly tint: Float32Array;
  readonly size: Float32Array;

  constructor(readonly count: number, twinkle = 0) {
    this.position = new Float32Array(count * 3);
    this.tint = new Float32Array(count * 3);
    this.size = new Float32Array(count);
    const phase = Float32Array.from({ length: count }, () => Math.random() * 7);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.position, 3));
    g.setAttribute('tint', new THREE.BufferAttribute(this.tint, 3));
    g.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    g.setAttribute('phase', new THREE.BufferAttribute(phase, 1));
    this.points = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: { viewHeight: view.height, time: view.time, twinkle: { value: twinkle } },
        ...LIGHT,
      }),
    );
    this.points.frustumCulled = false;
    this.points.renderOrder = 3;
  }

  set(i: number, p: THREE.Vector3 | readonly [number, number, number], color: THREE.ColorRepresentation, size: number) {
    const [x, y, z] = p instanceof THREE.Vector3 ? [p.x, p.y, p.z] : p;
    this.position.set([x, y, z], i * 3);
    const c = new THREE.Color(color);
    this.tint.set([c.r, c.g, c.b], i * 3);
    this.size[i] = size;
  }

  upload() {
    for (const name of ['position', 'tint', 'size']) this.points.geometry.getAttribute(name).needsUpdate = true;
  }
}

const GOLDEN = ['#ffd27a', '#ffb13d', '#fff0c2', '#ff8f4a'].map((c) => new THREE.Color(c));

/** Magic dust. Everything that moves through the room leaves some behind. */
export class Sparks {
  readonly glow: Glow;
  private vel: Float32Array;
  private life: Float32Array;
  private full: Float32Array;
  private base: Float32Array;
  private hue: THREE.Color[];
  private next = 0;
  private alive = 0;

  constructor(readonly count = 460, private palette = GOLDEN) {
    this.glow = new Glow(count, 0.35);
    this.vel = new Float32Array(count * 3);
    this.life = new Float32Array(count);
    this.full = new Float32Array(count).fill(1);
    this.base = new Float32Array(count);
    this.hue = Array.from({ length: count }, (_, i) => this.palette[i % this.palette.length]!);
    this.glow.points.visible = false;
  }

  emit(p: THREE.Vector3, n = 1, spread = 0.05, speed = 0.12, life = 1.4, size = 0.05) {
    for (let k = 0; k < n; k++) {
      const i = this.next;
      this.next = (i + 1) % this.count;
      const r = () => Math.random() * 2 - 1;
      this.glow.position.set([p.x + r() * spread, p.y + r() * spread, p.z + r() * spread], i * 3);
      this.vel.set([r() * speed, r() * speed + 0.04, r() * speed], i * 3);
      this.full[i] = this.life[i] = life * (0.5 + Math.random() * 0.8);
      this.base[i] = size * (0.4 + Math.random() * 0.9);
    }
    this.alive = 4;
    this.glow.points.visible = true;
  }

  update(dt: number) {
    if (!this.glow.points.visible) return;
    this.alive -= dt;
    if (this.alive < 0) this.glow.points.visible = false;
    const { position, tint, size } = this.glow;
    for (let i = 0; i < this.count; i++) {
      if (this.life[i]! <= 0) {
        size[i] = 0;
        continue;
      }
      this.life[i]! -= dt;
      const k = Math.max(0, this.life[i]! / this.full[i]!);
      this.vel[i * 3 + 1]! -= 0.11 * dt;
      for (let a = 0; a < 3; a++) position[i * 3 + a]! += this.vel[i * 3 + a]! * dt;
      const c = this.hue[i]!;
      tint.set([c.r * k, c.g * k, c.b * k], i * 3);
      size[i] = this.base[i]! * (0.35 + k * 0.65);
    }
    this.glow.upload();
  }
}
