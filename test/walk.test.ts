import { describe, expect, it } from 'vitest';
import { SPOTS } from '../src/scene/tree';
import { free, step, Walker } from '../src/scene/walk';

describe('walking around the cabin', () => {
  it('keeps feet out of the tree, the walls and the sofa', () => {
    const w = new Walker();
    w.start();
    expect(free(w)).toBe(true);
    // deterministic stumbling for five minutes
    for (let i = 0; i < 9000; i++) {
      w.stick.x = Math.sin(i / 37);
      w.stick.y = Math.cos(i / 91);
      w.turn(Math.sin(i / 211) * 0.05, 0);
      w.update(1 / 30);
      expect(free(w), `${w.x} ${w.z}`).toBe(true);
    }
  });

  it('walks the way you look', () => {
    const w = new Walker();
    w.start();
    w.yaw = Math.PI / 2; // facing the left wall
    w.keys.add('KeyW');
    for (let i = 0; i < 30; i++) w.update(1 / 30);
    expect(w.x).toBeLessThan(-1);
    expect(w.z).toBeCloseTo(1.5, 5);
  });

  it('lets somebody who really stands in the furniture walk out of it', () => {
    expect(step({ x: 0, z: -2.2 }, 0.1, 0)).toEqual({ x: 0.1, z: -2.2 });
    expect(step({ x: 0, z: 4 }, 0, 0.1, false)).toEqual({ x: 0, z: 4.1 });
  });

  it('can get close to every present', () => {
    for (const s of SPOTS) {
      const near = Array.from({ length: 64 }, (_, i) => ({ x: s.at[0] + Math.sin(i / 10) * 1.2, z: s.at[2] + Math.cos(i / 10) * 1.2 }));
      expect(near.some((p) => free(p)), s.shape).toBe(true);
    }
  });
});
