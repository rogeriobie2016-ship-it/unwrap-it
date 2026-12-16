// Textures painted at startup: wood, stone, wool, pine needles. No image files.
import * as THREE from 'three';

/** Same numbers every time, so the cabin always looks the same. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, repeat = true) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const grey = (v: number, a = 1) => `rgba(${v},${v},${v},${a})`;

/** Grain along x. Light, so the color underneath does the talking. */
export function wood() {
  const r = seeded(7);
  return paint(1024, 512, (c, W, H) => {
    c.fillStyle = '#c9b7a4';
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < 520; i++) {
      const y = r() * H;
      const dark = r() < 0.62;
      c.strokeStyle = dark ? `rgba(70,38,20,${0.05 + r() * 0.22})` : `rgba(255,236,208,${0.04 + r() * 0.14})`;
      c.lineWidth = 0.6 + r() * 3.4;
      const wave = 2 + r() * 9;
      const p = r() * 6;
      c.beginPath();
      for (let x = -20; x <= W + 20; x += 32) {
        // whole waves, so the texture repeats without a seam
        const yy = y + Math.sin((x / W) * Math.PI * 2 + p) * wave + Math.sin((x / W) * Math.PI * 6 + p * 2) * wave * 0.3;
        if (x < 0) c.moveTo(x, yy);
        else c.lineTo(x, yy);
      }
      c.stroke();
    }
    for (let i = 0; i < 7; i++) {
      const x = 60 + r() * (W - 120);
      const y = 40 + r() * (H - 80);
      for (let k = 7; k > 0; k--) {
        c.strokeStyle = `rgba(58,28,14,${0.12 + (7 - k) * 0.05})`;
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(x, y, k * 4.6, k * 2.5, 0.1, 0, Math.PI * 2);
        c.stroke();
      }
      c.fillStyle = 'rgba(40,18,9,0.7)';
      c.beginPath();
      c.ellipse(x, y, 5, 3, 0.1, 0, Math.PI * 2);
      c.fill();
    }
  });
}

/** Irregular blocks with mortar between them. */
export function stone() {
  const r = seeded(21);
  return paint(1024, 1024, (c, W, H) => {
    c.fillStyle = '#4b4139';
    c.fillRect(0, 0, W, H);
    const rows = 8;
    const rh = H / rows;
    for (let y = 0; y < rows; y++) {
      const cuts = [0];
      while (cuts.at(-1)! < W - 170) cuts.push(cuts.at(-1)! + 120 + r() * 130);
      cuts.push(W);
      const shift = r() * 160;
      for (let i = 0; i < cuts.length - 1; i++) {
        const w = cuts[i + 1]! - cuts[i]!;
        const v = 128 + r() * 70;
        const tone = `rgb(${v + 8},${v - 4},${v - 18})`;
        const bumps = Array.from({ length: 60 }, () => [r(), r(), r(), r()] as const);
        for (const wrap of [0, -W]) {
          const x = cuts[i]! + shift + wrap;
          if (x > W || x + w < 0) continue;
          c.save();
          c.beginPath();
          c.roundRect(x + 6, y * rh + 6, w - 12, rh - 12, 26);
          c.clip();
          c.fillStyle = tone;
          c.fillRect(x, y * rh, w, rh);
          for (const [a, b, s, d] of bumps) {
            c.fillStyle = d < 0.5 ? grey(30, 0.05 + s * 0.09) : grey(255, 0.04 + s * 0.08);
            c.beginPath();
            c.ellipse(x + a * w, y * rh + b * rh, 4 + s * 26, 3 + s * 13, d * 3, 0, Math.PI * 2);
            c.fill();
          }
          // lit from above, dark at the bottom edge
          const g = c.createLinearGradient(0, y * rh, 0, (y + 1) * rh);
          g.addColorStop(0, 'rgba(255,240,214,0.34)');
          g.addColorStop(0.2, 'rgba(255,240,214,0.05)');
          g.addColorStop(0.75, 'rgba(20,10,6,0.06)');
          g.addColorStop(1, 'rgba(20,10,6,0.5)');
          c.fillStyle = g;
          c.fillRect(x, y * rh, w, rh);
          c.restore();
        }
      }
    }
  });
}

/** A worn wool rug, with a border and a medallion. */
export function rug() {
  const r = seeded(3);
  return paint(
    1024,
    1024,
    (c, W) => {
      const R = W / 2;
      c.translate(R, R);
      const disc = (rad: number, color: string) => {
        c.fillStyle = color;
        c.beginPath();
        c.arc(0, 0, rad, 0, Math.PI * 2);
        c.fill();
      };
      disc(R - 4, '#c99a4b');
      disc(R - 22, '#5e1420');
      disc(R - 96, '#c99a4b');
      disc(R - 108, '#1f3a34');
      disc(R - 160, '#c99a4b');
      disc(R - 170, '#7c1c28');
      for (let i = 0; i < 36; i++) {
        c.save();
        c.rotate((i / 36) * Math.PI * 2);
        c.translate(0, -(R - 59));
        c.fillStyle = i % 2 ? '#e4c88d' : '#c4533f';
        c.beginPath();
        c.moveTo(0, -24);
        c.lineTo(17, 0);
        c.lineTo(0, 24);
        c.lineTo(-17, 0);
        c.fill();
        c.restore();
      }
      for (let i = 0; i < 12; i++) {
        c.save();
        c.rotate((i / 12) * Math.PI * 2);
        c.fillStyle = i % 2 ? '#c99a4b' : '#24463e';
        c.beginPath();
        c.ellipse(0, -205, 34, 100, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = '#e4c88d';
        c.beginPath();
        c.ellipse(0, -205, 10, 60, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
      disc(112, '#c99a4b');
      disc(102, '#24463e');
      disc(40, '#e4c88d');
      // yarn
      c.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < 24000; i++) {
        c.fillStyle = r() < 0.5 ? 'rgba(20,6,6,0.17)' : 'rgba(255,228,190,0.1)';
        c.fillRect((r() - 0.5) * W, (r() - 0.5) * W, 2 + r() * 7, 2);
      }
    },
    false,
  );
}

/** One bushy pine branch, growing toward the top of the picture. */
export function pine() {
  const r = seeded(11);
  const t = paint(
    512,
    512,
    (c, W, H) => {
      const needle = (x: number, y: number, a: number, len: number, color: string, w: number) => {
        c.strokeStyle = color;
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + Math.sin(a) * len * 0.6, y - Math.cos(a) * len * 0.5, x + Math.sin(a) * len, y - Math.cos(a) * len + len * 0.1);
        c.stroke();
      };
      c.lineCap = 'round';
      const twigs: [number, number, number, number][] = [[W / 2, H - 4, 0, 470]];
      for (let i = 0; i < 12; i++) {
        const side = i % 2 ? 1 : -1;
        const u = 0.04 + (i / 12) * 0.72;
        twigs.push([W / 2, H - 4 - u * 470, side * (0.82 - u * 0.25), 235 * (1 - u * 0.62)]);
      }
      for (const [x, y, a, len] of twigs) {
        c.strokeStyle = '#4a3222';
        c.lineWidth = 7;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.sin(a) * len * 0.9, y - Math.cos(a) * len * 0.9);
        c.stroke();
      }
      for (const layer of [0, 1, 2]) {
        for (const [x, y, a, len] of twigs) {
          for (let d = 0; d < len; d += 3.1) {
            const u = d / len;
            const px = x + Math.sin(a) * d;
            const py = y - Math.cos(a) * d;
            for (const s of [-1, 1]) {
              const g = [58, 88, 122][layer]! + r() * 34;
              const warm = r() * 22;
              needle(px, py, a + s * (0.5 + r() * 0.75) * (1 - u * 0.55), (36 + r() * 26) * (1 - u * 0.35), `rgb(${g * 0.42 + warm},${g},${g * 0.5})`, 2.2 - layer * 0.35);
            }
          }
        }
      }
    },
    false,
  );
  t.generateMipmaps = true;
  return t;
}

/** Texture coordinates from the shape itself: each face is painted straight on, `size` meters per repeat. */
export function projectUV(g: THREE.BufferGeometry, size: number, grain: 'x' | 'y' | 'z' | null = null) {
  const p = g.getAttribute('position');
  const n = g.getAttribute('normal');
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    const [a, b, c] = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
    let u: number;
    let v: number;
    if (a >= b && a >= c) [u, v] = [z, y];
    else if (b >= c) [u, v] = [x, z];
    else [u, v] = [x, y];
    // wood grain runs along one axis, whatever the face
    if (grain === 'y') [u, v] = a >= c ? [y, z] : [y, x];
    if (grain === 'z') [u, v] = [z, b > a ? x : y];
    uv[i * 2] = u / size;
    uv[i * 2 + 1] = v / (grain ? size / 2 : size);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
