// Wrapping paper. All the patterns live in one picture, so every present under the tree shares one material.
import * as THREE from 'three';
import { BRAND, drawLogo, wavyStar } from '../brand';

export type Paper = 'stripes' | 'tartan' | 'forest' | 'night' | 'kraft' | 'berry' | 'snow' | 'scout';
export const PAPERS: Paper[] = ['stripes', 'tartan', 'forest', 'night', 'kraft', 'berry', 'snow', 'scout'];

/** The ribbon that goes with each paper. */
export const RIBBON: Record<Paper, string> = {
  stripes: '#1f6b4a',
  tartan: '#e8c469',
  forest: '#d9a93c',
  night: '#e9c46a',
  kraft: '#b3202c',
  berry: '#f2dfbd',
  snow: '#b3202c',
  scout: '#111111',
};

const CELL = 512;
const COLS = 4;
const W = CELL * COLS;
const H = CELL * 2;
const EDGE = 18;

type C = CanvasRenderingContext2D;
const dot = (c: C, x: number, y: number, r: number) => {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
};
const star = (c: C, x: number, y: number, r: number, points = 5, inner = 0.42) => {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / points) * Math.PI;
    const k = i % 2 ? r * inner : r;
    c.lineTo(x + Math.sin(a) * k, y - Math.cos(a) * k);
  }
  c.fill();
};
const flake = (c: C, x: number, y: number, r: number) => {
  c.save();
  c.translate(x, y);
  c.lineWidth = r * 0.15;
  c.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    c.rotate(Math.PI / 3);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, -r);
    c.moveTo(-r * 0.3, -r * 0.88);
    c.lineTo(0, -r * 0.56);
    c.lineTo(r * 0.3, -r * 0.88);
    c.stroke();
  }
  c.restore();
};

const DRAW: Record<Paper, (c: C) => void> = {
  stripes: (c) => {
    c.fillStyle = '#f4e8d3';
    c.fillRect(0, 0, CELL, CELL);
    c.strokeStyle = '#b3202c';
    for (let i = -8; i < 16; i++) {
      c.lineWidth = i % 2 ? 9 : 34;
      c.beginPath();
      c.moveTo(i * 44, CELL + 20);
      c.lineTo(i * 44 + CELL + 40, -20);
      c.stroke();
    }
  },
  tartan: (c) => {
    c.fillStyle = '#8f1a24';
    c.fillRect(0, 0, CELL, CELL);
    for (const turn of [0, 1]) {
      c.save();
      if (turn) {
        c.translate(CELL, 0);
        c.rotate(Math.PI / 2);
      }
      for (let x = 0; x < CELL; x += 128) {
        c.fillStyle = 'rgba(18,58,44,0.62)';
        c.fillRect(x + 12, 0, 46, CELL);
        c.fillStyle = 'rgba(232,196,105,0.75)';
        c.fillRect(x + 33, 0, 5, CELL);
        c.fillStyle = 'rgba(245,235,215,0.5)';
        c.fillRect(x + 94, 0, 4, CELL);
      }
      c.restore();
    }
  },
  forest: (c) => {
    c.fillStyle = '#1b4d3a';
    c.fillRect(0, 0, CELL, CELL);
    for (let y = 0; y < 6; y++)
      for (let x = 0; x < 6; x++) {
        const [px, py] = [(x + (y % 2 ? 0.75 : 0.25)) * 88, y * 88 + 40];
        c.fillStyle = '#d9a93c';
        if ((x + y) % 3 === 0) star(c, px, py, 20);
        else {
          c.fillStyle = '#8fc29a';
          for (const k of [0, 1, 2]) {
            c.beginPath();
            c.moveTo(px, py - 26 + k * 13);
            c.lineTo(px + 9 + k * 5, py - 6 + k * 13);
            c.lineTo(px - 9 - k * 5, py - 6 + k * 13);
            c.fill();
          }
        }
      }
  },
  night: (c) => {
    c.fillStyle = '#1c2748';
    c.fillRect(0, 0, CELL, CELL);
    c.fillStyle = '#e9c46a';
    for (let i = 0; i < 70; i++) star(c, (i * 197) % CELL, (i * 331 + (i % 7) * 23) % CELL, 5 + ((i * 7) % 5) * 4.4, i % 3 ? 4 : 5, i % 3 ? 0.28 : 0.42);
  },
  kraft: (c) => {
    c.fillStyle = '#b98d5e';
    c.fillRect(0, 0, CELL, CELL);
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = i % 2 ? 'rgba(70,40,18,0.13)' : 'rgba(255,236,204,0.14)';
      c.fillRect((i * 97) % CELL, (i * 211) % CELL, 8 + (i % 5) * 5, 1.5);
    }
    c.strokeStyle = 'rgba(255,248,232,0.85)';
    for (let i = 0; i < 11; i++) flake(c, 50 + ((i * 173) % 420), 46 + ((i * 127) % 430), 20 + (i % 3) * 9);
  },
  berry: (c) => {
    c.fillStyle = '#6b1730';
    c.fillRect(0, 0, CELL, CELL);
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 7; x++) {
        c.fillStyle = (x + y) % 2 ? '#f2dfbd' : '#d15b6e';
        dot(c, (x + (y % 2 ? 0.75 : 0.25)) * 75, y * 75 + 32, (x + y) % 2 ? 9 : 17);
      }
  },
  snow: (c) => {
    c.fillStyle = '#e9edf0';
    c.fillRect(0, 0, CELL, CELL);
    c.strokeStyle = '#b3202c';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) flake(c, (x + (y % 2 ? 0.78 : 0.28)) * 128, y * 128 + 62, 34);
    c.fillStyle = '#1f6b4a';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) dot(c, (x + (y % 2 ? 0.28 : 0.78)) * 128, y * 128 + 62, 9);
  },
  scout: (c) => {
    c.fillStyle = BRAND.gold;
    c.fillRect(0, 0, CELL, CELL);
    for (let y = 0; y < 8; y++)
      for (let x = -1; x < 3; x++) {
        const px = x * 246 + (y % 2 ? 123 : 0);
        drawLogo(c, px, y * 66 + 24, 168, y % 2 ? '#ffffff' : '#111111');
        c.strokeStyle = '#111111';
        c.lineWidth = 3.4;
        c.beginPath();
        wavyStar(17, 64).forEach(([a, b], i) => (i ? c.lineTo(px + 206 + a, y * 66 + 32 + b) : c.moveTo(px + 206 + a, y * 66 + 32 + b)));
        c.closePath();
        c.stroke();
      }
  },
};

let shared: THREE.MeshStandardMaterial | null = null;

/** One material for every wrapped thing. Ribbons use its white corner, tinted by their vertex color. */
export function wrapMaterial() {
  if (shared) return shared;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  PAPERS.forEach((p, i) => {
    c.save();
    c.translate((i % COLS) * CELL, Math.floor(i / COLS) * CELL);
    c.beginPath();
    c.rect(0, 0, CELL, CELL);
    c.clip();
    DRAW[p](c);
    c.restore();
  });
  c.fillStyle = '#ffffff';
  c.fillRect(W - 10, H - 10, 10, 10);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  shared = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.52, side: THREE.DoubleSide });
  return shared;
}

export const WHITE: [number, number] = [(W - 5) / W, 5 / H];

/** Where a point of the paper falls in the big picture. u and v go from 0 to 1 across one sheet. */
export function sheetUV(paper: Paper, u: number, v: number): [number, number] {
  const i = PAPERS.indexOf(paper);
  const k = (t: number) => EDGE + THREE.MathUtils.clamp(t, 0, 1) * (CELL - EDGE * 2);
  return [((i % COLS) * CELL + k(u)) / W, 1 - (Math.floor(i / COLS) * CELL + k(1 - v)) / H];
}
