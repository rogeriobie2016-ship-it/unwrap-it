// Pictures to send around: little portraits of the 3D gifts, the "I just won this" card, the quiz result,
// a gift tag to print, the wishlist and the photo card. All in Scout House colors.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BRAND, drawLogo, SANS, wavyStar, type Tint } from './brand';
import type { Gift, Rarity } from './gifts/bank';
import { sculpt } from './gifts/models';
import { drawQr } from './qr';
import { PERSONAS, type Result } from './quiz';
import { BASE_ODDS } from './rng';
import { disposeTree } from './scene/kit';

const INK = BRAND.ink;
const DISPLAY = '"Bagel Fat One", system-ui, sans-serif';
const PORTRAIT = 560;
const W = 1080;
const H = 1350;
const EDGE = 64;

export const RARITY_TINT: Record<Rarity, Tint> = { common: 'green', rare: 'blue', legendary: 'gold' };

const portraits = new Map<string, HTMLCanvasElement>();

/** Renders the gifts that were not photographed yet, then closes the studio. */
export function portrait(ids: string[], initial = ''): Map<string, HTMLCanvasElement> {
  // only the sweater depends on who it is for
  const key = (id: string) => (id === 'wizard-sweater' ? `${id}/${initial}` : id);
  const todo = [...new Set(ids)].filter((id) => !portraits.has(key(id)));
  if (todo.length) {
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(PORTRAIT, PORTRAIT, false);
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1;
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.42;
    const sun = new THREE.DirectionalLight('#fff1d8', 1.9);
    sun.position.set(1.6, 3.2, 2.4);
    scene.add(new THREE.HemisphereLight('#fff0f6', '#a8456a', 0.75), sun);
    const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20);
    for (const id of todo) {
      const model = sculpt(id, { initial });
      model.tick?.(1);
      const ball = new THREE.Box3().setFromObject(model.root).getBoundingSphere(new THREE.Sphere());
      model.root.position.copy(ball.center).negate();
      const pose = new THREE.Group();
      pose.add(model.root);
      pose.rotation.y = -0.4;
      scene.add(pose);
      const d = (ball.radius * 0.94) / Math.sin(THREE.MathUtils.degToRad(12));
      cam.position.set(0, d * 0.2, d);
      cam.lookAt(0, 0, 0);
      renderer.render(scene, cam);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = PORTRAIT;
      canvas.getContext('2d')!.drawImage(renderer.domElement, 0, 0);
      portraits.set(key(id), canvas);
      scene.remove(pose);
      disposeTree(pose);
    }
    env.dispose();
    pmrem.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return new Map(ids.map((id) => [id, portraits.get(key(id))!]));
}

// ——— layout helpers ———

function split(c: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && c.measureText(next).width > max) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

function lines(c: CanvasRenderingContext2D, text: string, max: number, limit: number): string[] {
  const out = split(c, text, max);
  if (out.length <= limit) return out;
  const cut = out.slice(0, limit);
  let last = cut[limit - 1]!;
  while (last && c.measureText(`${last}…`).width > max) last = last.slice(0, -1);
  cut[limit - 1] = `${last.replace(/[\s.,:;]+$/, '')}…`;
  return cut;
}

function page(tint: Tint) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d')!;
  c.fillStyle = BRAND[tint];
  c.fillRect(0, 0, W, H);
  c.fillStyle = INK;
  c.textBaseline = 'alphabetic';
  return { canvas, c };
}

function fit(c: CanvasRenderingContext2D, text: string, size: number, max: number, font = (s: number) => `800 ${s}px ${SANS}`) {
  do c.font = font(size);
  while (c.measureText(text).width > max && (size -= 2) > 20);
  return size;
}

/** Their wordmark, and what this is, along the top. */
function letterhead(c: CanvasRenderingContext2D) {
  drawLogo(c, EDGE, 62, 400, INK);
  c.fillStyle = INK;
  c.textAlign = 'right';
  c.font = `800 46px ${SANS}`;
  c.fillText('CHRISTMAS', W - EDGE, 101);
  c.textAlign = 'left';
}

/** Capitals as big as they fit in this many rows. Returns where the next thing can start. */
function shout(c: CanvasRenderingContext2D, text: string, y: number, biggest: number, rows: number, max = W - EDGE * 2) {
  const words = text.toUpperCase();
  let size = biggest;
  let out: string[];
  do {
    c.font = `800 ${size}px ${SANS}`;
    out = split(c, words, max);
  } while ((out.length > rows || out.some((l) => c.measureText(l).width > max)) && (size -= 2) > 30);
  out.forEach((l, i) => c.fillText(l, EDGE - size * 0.04, y + size * 0.76 + i * size * 0.94));
  return y + size * 0.76 + (out.length - 1) * size * 0.94;
}

function star(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, turn = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  c.fillStyle = color;
  c.beginPath();
  wavyStar(r, 200).forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b)));
  c.fill();
  c.restore();
}

function sticker(c: CanvasRenderingContext2D, x: number, y: number, r: number, rows: string[]) {
  star(c, x, y, r, INK, 0.2);
  c.save();
  c.translate(x, y);
  c.rotate(0.14);
  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  rows.forEach((t, i) => {
    fit(c, t, i ? 34 : 40, r * 1.3);
    c.fillText(t, 0, (i - (rows.length - 1) / 2) * 42);
  });
  c.restore();
}

const FOOT = 1112;
/** The black band with the code. Everybody who sees the card can join. */
function invite(c: CanvasRenderingContext2D, link: string, title: string, text: string) {
  c.fillStyle = INK;
  c.fillRect(0, FOOT, W, H - FOOT);
  const size = 190;
  const y = FOOT + (H - FOOT - size) / 2;
  drawQr(c, link, EDGE, y, size);
  const x = EDGE + size + 40;
  const room = W - EDGE - x;
  c.textAlign = 'left';
  c.fillStyle = '#ffffff';
  fit(c, title, 52, room);
  c.fillText(title, x, y + 52);
  c.font = `500 34px ${SANS}`;
  lines(c, text, room, 2).forEach((l, i) => c.fillText(l, x, y + 102 + i * 42));
  fit(c, short(link), 26, room, (s) => `600 ${s}px ${SANS}`);
  c.fillText(short(link), x, y + 184);
}
const short = (link: string) => link.replace(/^https?:\/\//, '').replace(/[#?].*$/, '').replace(/\/$/, '');

// ——— the cards ———

export interface WinCard {
  gift: Gift;
  initial: string;
  link: string;
  /** Who sent it, when it came inside a link. */
  from?: string;
}
export function winCard({ gift, initial, link, from }: WinCard): HTMLCanvasElement {
  const { canvas, c } = page(RARITY_TINT[gift.rarity]);
  letterhead(c);
  c.font = `800 56px ${SANS}`;
  c.fillText(from ? `${from.toUpperCase().slice(0, 18)} SENT ME` : 'I JUST WON', EDGE, 222);
  const under = shout(c, gift.name, 250, 112, 2);
  const cy = (under + FOOT) / 2 + 6;
  const r = Math.min(340, (FOOT - under) / 2 - 2);
  star(c, W / 2, cy, r, '#ffffff');
  const size = r * 1.62;
  c.drawImage(portrait([gift.id], initial).get(gift.id)!, W / 2 - size / 2, cy - size / 2, size, size);
  sticker(c, W - 170, cy - r * 0.62, 122, [gift.rarity.toUpperCase(), `${BASE_ODDS[gift.rarity]}% chance`]);
  // what it said
  c.save();
  c.translate(196, cy + r * 0.66);
  c.rotate(-0.06);
  c.font = `36px ${DISPLAY}`;
  const said = lines(c, gift.quote, 300, 3);
  const bw = Math.max(...said.map((l) => c.measureText(l).width)) + 48;
  const bh = said.length * 40 + 34;
  c.fillStyle = INK;
  c.beginPath();
  c.roundRect(-bw / 2, -bh / 2, bw, bh, 28);
  c.fill();
  c.fillStyle = '#ffffff';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  said.forEach((l, i) => c.fillText(l, 0, (i - (said.length - 1) / 2) * 40 + 2));
  c.restore();
  invite(c, link, 'SCAN TO UNWRAP YOURS', 'Then send one to a friend.');
  return canvas;
}

export function quizCard(result: Result, gift: Gift, o: { name?: string; link: string; initial: string }): HTMLCanvasElement {
  const p = PERSONAS[result.who];
  const { canvas, c } = page(p.tint);
  letterhead(c);
  c.font = `800 56px ${SANS}`;
  c.fillText(o.name ? `AT CHRISTMAS, ${o.name.toUpperCase().slice(0, 14)} IS` : 'AT CHRISTMAS, I’M', EDGE, 222);
  const under = shout(c, p.name, 250, 150, 2);
  const top = FOOT - 60 - result.mix.length * 74;
  const cy = (under + top) / 2 + 8;
  const r = Math.min(270, (top - under) / 2 - 6);
  star(c, W / 2, cy, r, '#ffffff');
  const size = r * 1.6;
  c.drawImage(portrait([gift.id], o.initial).get(gift.id)!, W / 2 - size / 2, cy - size / 2, size, size);
  sticker(c, W / 2 + r + 60, cy - r * 0.4, 118, ['MY GIFT']);
  result.mix.forEach(([who, percent], i) => {
    const y = top + 26 + i * 74;
    c.fillStyle = 'rgba(255,255,255,0.4)';
    c.beginPath();
    c.roundRect(EDGE, y, W - EDGE * 2, 58, 29);
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = INK;
    c.fillRect(EDGE, y, ((W - EDGE * 2) * percent) / 100, 58);
    c.restore();
    const label = `${percent}% ${PERSONAS[who].name}`;
    c.font = `700 32px ${SANS}`;
    c.textAlign = 'left';
    // the label stays readable on both halves of the bar
    for (const [color, from, to] of [[INK, percent, 100], ['#ffffff', 0, percent]] as const) {
      c.save();
      c.beginPath();
      c.rect(EDGE + ((W - EDGE * 2) * from) / 100, y, ((W - EDGE * 2) * (to - from)) / 100, 58);
      c.clip();
      c.fillStyle = color;
      c.fillText(label, EDGE + 26, y + 41);
      c.restore();
    }
  });
  invite(c, o.link, 'WHO ARE YOU?', 'Scan, take the quiz and unwrap your gift.');
  return canvas;
}

/** To print and tie to a real present. The code is the whole gift, letter included. */
export function giftTag(link: string, to: string, from: string): HTMLCanvasElement {
  const { canvas, c } = page('pink');
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.arc(W / 2, 74, 30, 0, 7);
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 8;
  c.stroke();
  c.fillStyle = INK;
  c.textAlign = 'center';
  const title = to ? `FOR ${to.toUpperCase()}` : 'FOR YOU';
  const size = fit(c, title, 120, W - EDGE * 2);
  c.fillText(title, W / 2, 160 + size * 0.5);
  c.font = `600 40px ${SANS}`;
  c.fillText(`from ${from}`, W / 2, 160 + size * 0.5 + 60);
  c.fillStyle = '#ffffff';
  c.beginPath();
  c.roundRect(W / 2 - 410, 336, 820, 820, 48);
  c.fill();
  drawQr(c, link, W / 2 - 380, 366, 760);
  c.fillStyle = INK;
  c.font = `800 44px ${SANS}`;
  c.fillText('SCAN ME BEFORE YOU UNWRAP ME', W / 2, 1226);
  drawLogo(c, W / 2, 1268, 330, INK, 'center');
  return canvas;
}

export function wishlistTitle(name: string) {
  return name ? `${name}’s absurd wishlist` : 'My absurd wishlist';
}

export function wishlistPoster(name: string, gifts: Gift[], initial: string, link: string): HTMLCanvasElement {
  const { canvas, c } = page('blue');
  letterhead(c);
  const shown = gifts.slice(0, 5);
  const pics = portrait(shown.map((g) => g.id), initial);
  const under = shout(c, wishlistTitle(name), 168, 96, 2);
  const top = under + 40;
  const row = Math.min(230, (FOOT - 24 - top) / shown.length);
  shown.forEach((g, i) => {
    const y = top + i * row;
    const size = Math.min(row - 10, 190);
    star(c, EDGE + size / 2, y + row / 2, size / 2 + 4, '#ffffff');
    c.drawImage(pics.get(g.id)!, EDGE + size * 0.1, y + row / 2 - size * 0.4, size * 0.8, size * 0.8);
    const x = EDGE + size + 34;
    const w = W - EDGE - x;
    c.textAlign = 'left';
    c.fillStyle = INK;
    fit(c, g.name, 42, w);
    c.fillText(g.name, x, y + row / 2 - 20);
    c.font = `500 29px ${SANS}`;
    lines(c, g.real, w, 2).forEach((l, j) => c.fillText(l, x, y + row / 2 + 20 + j * 35));
  });
  const more = gifts.length - shown.length;
  invite(c, link, 'SCAN TO GIVE ME ONE', more > 0 ? `${more} more ${more === 1 ? 'wish' : 'wishes'} in the link.` : 'It arrives still wrapped.');
  return canvas;
}

export function photoCard(photo: HTMLCanvasElement, letter: string, from: string): HTMLCanvasElement {
  const { canvas, c } = page('gold');
  const w = W - EDGE * 2;
  const h = letter ? 850 : 1130;
  const k = Math.max(w / photo.width, h / photo.height);
  c.save();
  c.beginPath();
  c.roundRect(EDGE, EDGE, w, h, 36);
  c.clip();
  c.drawImage(photo, EDGE + (w - photo.width * k) / 2, EDGE + (h - photo.height * k) / 2, photo.width * k, photo.height * k);
  c.restore();
  if (letter) {
    c.fillStyle = INK;
    c.font = `500 42px ${SANS}`;
    const text = lines(c, letter, w, from ? 4 : 5);
    text.forEach((l, i) => c.fillText(l, EDGE, 990 + i * 54));
    if (from) {
      c.font = `800 42px ${SANS}`;
      c.fillText(from, EDGE, 990 + text.length * 54 + 8);
    }
  }
  drawLogo(c, W - EDGE, H - 74, 260, INK, 'right');
  return canvas;
}
