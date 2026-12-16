// One instanced mesh for all the paper: a whole burst is a single draw call.
import * as THREE from 'three';

const COLORS = ['#ff2d55', '#ffbe1a', '#12a066', '#4cc9ff', '#ff8fd0', '#ffffff', '#7a4df0'].map((c) => new THREE.Color(c));
const GOLD = ['#ffbe1a', '#ffe27a', '#fff6d8', '#ff9d00'].map((c) => new THREE.Color(c));
const COUNT = 170;

export class Confetti {
  readonly mesh: THREE.InstancedMesh;
  private pos = new Float32Array(COUNT * 3);
  private vel = new Float32Array(COUNT * 3);
  private spin = new Float32Array(COUNT * 3);
  private age = 99;
  private dummy = new THREE.Object3D();

  constructor() {
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.02, 0.013), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), COUNT);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    for (let i = 0; i < COUNT; i++) this.mesh.setColorAt(i, COLORS[0]!);
  }

  burst(at: THREE.Vector3, gold = false) {
    const palette = gold ? GOLD : COLORS;
    for (let i = 0; i < COUNT; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * 0.75;
      this.pos.set([at.x, at.y, at.z], i * 3);
      this.vel.set([Math.cos(a) * r, 0.9 + Math.random() * 1.7, Math.sin(a) * r], i * 3);
      this.spin.set([Math.random() * 12, Math.random() * 12, Math.random() * 6], i * 3);
      this.mesh.setColorAt(i, palette[i % palette.length]!);
    }
    this.mesh.instanceColor!.needsUpdate = true;
    this.age = 0;
    this.mesh.visible = true;
  }

  update(dt: number) {
    if (!this.mesh.visible) return;
    this.age += dt;
    if (this.age > 4) {
      this.mesh.visible = false;
      return;
    }
    const { pos, vel, spin, dummy } = this;
    const drag = Math.exp(-dt * 1.9);
    const size = Math.min(1, (4 - this.age) * 1.2);
    for (let i = 0; i < COUNT; i++) {
      const j = i * 3;
      vel[j]! *= drag;
      vel[j + 2]! *= drag;
      vel[j + 1] = vel[j + 1]! * drag - 1.7 * dt;
      for (let k = 0; k < 3; k++) pos[j + k]! += vel[j + k]! * dt;
      dummy.position.set(pos[j]! + Math.sin(this.age * 5 + i) * 0.015, pos[j + 1]!, pos[j + 2]!);
      dummy.rotation.set(spin[j]! * this.age, spin[j + 1]! * this.age, spin[j + 2]! * this.age);
      dummy.scale.setScalar(size);
      dummy.updateMatrix();
      this.mesh.setMatrixAt(i, dummy.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
