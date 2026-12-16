// Text in the world: the speech bubble, and the button panel used inside a headset
// (there is no HTML in there). Both are drawn on a canvas.
import * as THREE from 'three';
import { BRAND, SANS, type Tint } from '../brand';

const INK = '#111111';
const DISPLAY = '"Bagel Fat One", system-ui, sans-serif';
const BODY = SANS;

export interface PanelButton {
  id: string;
  label: string;
  kind?: 'primary' | 'white' | 'line';
}
export interface PanelSpec {
  eyebrow?: string;
  title: string;
  lines?: string[];
  buttons: PanelButton[];
  /** 'tree' stands to the left of the tree, 'side' sits next to the open gift. */
  place: 'tree' | 'side';
  tint?: Tint;
  /** Put aside: only a strip with a way back and a way out. */
  folded?: boolean;
  /** The one thing worth doing while it is folded. */
  quick?: PanelButton;
}

const KINDS = {
  primary: ['#000000', '#ffffff'],
  white: ['#ffffff', INK],
  line: ['rgba(255,255,255,0.42)', INK],
} as const;

function wrap(c: CanvasRenderingContext2D, text: string, max: number): string[] {
  const lines: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (line && c.measureText(next).width > max) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
  }
  return lines;
}

/** A plane with its own canvas texture, resized to whatever gets drawn. */
class Board {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  protected canvas = document.createElement('canvas');
  protected c = this.canvas.getContext('2d')!;

  constructor(readonly width: number) {
    const material = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, depthWrite: false });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
    this.mesh.visible = false;
    this.mesh.renderOrder = 5;
  }

  protected upload(resized: boolean) {
    const m = this.mesh.material;
    if (resized || !m.map) {
      m.map?.dispose();
      m.map = new THREE.CanvasTexture(this.canvas);
      m.map.colorSpace = THREE.SRGBColorSpace;
      m.map.anisotropy = 8;
      m.needsUpdate = true;
      this.mesh.scale.set(this.width, this.height, 1);
    }
    m.map.needsUpdate = true;
  }
  /** In meters. */
  get height() {
    return (this.width * this.canvas.height) / this.canvas.width;
  }
}

export class Bubble extends Board {
  constructor(width = 0.54) {
    super(width);
  }
  say(text: string) {
    const { c, canvas } = this;
    const W = 1024;
    const size = 80;
    c.font = `${size}px ${DISPLAY}`;
    const lines = wrap(c, text, W - 170);
    const widest = Math.max(...lines.map((l) => c.measureText(l).width));
    const h = lines.length * size * 1.12 + 80;
    canvas.width = W;
    canvas.height = Math.ceil(h + 74);
    const w = Math.max(340, widest + 120);
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.roundRect((W - w) / 2, 4, w, h, 62);
    c.fill();
    c.beginPath();
    c.moveTo(W / 2 - 46, h - 4);
    c.quadraticCurveTo(W / 2 - 14, h + 36, W / 2 - 34, h + 70);
    c.quadraticCurveTo(W / 2 + 40, h + 50, W / 2 + 46, h - 4);
    c.fill();
    c.font = `${size}px ${DISPLAY}`;
    c.fillStyle = INK;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    lines.forEach((l, i) => c.fillText(l, W / 2, 48 + size * 1.12 * (i + 0.5)));
    this.upload(true);
    this.mesh.visible = true;
  }
  /** 0 hidden, 1 full size. */
  grow(k: number) {
    this.mesh.scale.set(this.width * k, this.height * k, 1);
  }
  hide() {
    this.mesh.visible = false;
  }
}

interface Rect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export class Panel extends Board {
  spec: PanelSpec | null = null;
  private rects: Rect[] = [];
  private hovered: string | null = null;

  constructor() {
    super(0.62);
  }

  show(spec: PanelSpec | null) {
    this.spec = spec;
    this.hovered = null;
    this.mesh.visible = !!spec;
    if (spec) this.draw(true);
  }

  /** Which button is under this texture coordinate? */
  at(uv: THREE.Vector2): string | null {
    const x = uv.x * this.canvas.width;
    const y = (1 - uv.y) * this.canvas.height;
    return this.rects.find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h)?.id ?? null;
  }

  /** True when the ray just arrived on a new button. */
  hover(id: string | null) {
    if (id === this.hovered) return false;
    this.hovered = id;
    if (this.spec) this.draw(false);
    return id !== null;
  }

  private button(r: Rect, label: string, bg: string, fg: string, size: number) {
    const { c } = this;
    const on = this.hovered === r.id;
    this.rects.push(r);
    c.fillStyle = on ? (bg === '#ffffff' ? '#000000' : '#ffffff') : bg;
    c.beginPath();
    c.roundRect(r.x, r.y, r.w, r.h, r.h / 2);
    c.fill();
    c.fillStyle = on ? (bg === '#ffffff' ? '#ffffff' : INK) : fg;
    c.textAlign = 'center';
    do c.font = `700 ${size}px ${BODY}`;
    while (c.measureText(label).width > r.w - 40 && (size -= 2) > 24);
    c.fillText(label, r.x + r.w / 2, r.y + r.h / 2 + 2);
    c.textAlign = 'left';
  }

  private strip(resize: boolean) {
    const { c, canvas } = this;
    if (resize) {
      canvas.width = 1024;
      canvas.height = 130;
    }
    c.clearRect(0, 0, 1024, 130);
    c.textBaseline = 'middle';
    this.rects = [];
    const { quick, tint } = this.spec!;
    let x = quick ? 12 : 220;
    if (quick) this.button({ id: quick.id, x, y: 15, w: 400, h: 100 }, quick.label, '#ffffff', INK, 46);
    if (quick) x += 416;
    this.button({ id: 'fold', x, y: 15, w: 360, h: 100 }, 'Show menu', BRAND[tint ?? 'gold'], INK, 46);
    this.button({ id: 'xr-exit', x: x + 376, y: 15, w: 200, h: 100 }, 'Exit', '#000000', '#ffffff', 46);
    this.upload(resize);
  }

  private draw(resize: boolean) {
    const { c, canvas } = this;
    const spec = this.spec!;
    const W = 1024;
    if (spec.folded) return this.strip(resize);
    const PAD = 60;
    const BH = 112;
    const inner = W - PAD * 2;
    const cols = 1;
    c.font = `800 78px ${SANS}`;
    const title = wrap(c, spec.title.toUpperCase(), inner - (spec.eyebrow ? 0 : 360));
    c.font = `500 46px ${BODY}`;
    const body = (spec.lines ?? []).map((l) => wrap(c, l, inner));
    const rows = Math.ceil(spec.buttons.length / cols);
    const textH = (spec.eyebrow ? 66 : 0) + title.length * 90 + body.reduce((n, l) => n + l.length * 56 + 22, 0);
    const H = PAD + textH + 18 + rows * (BH + 20) + PAD - 20;
    if (resize) {
      canvas.width = W;
      canvas.height = H;
    }
    c.clearRect(0, 0, W, H);
    c.fillStyle = BRAND[spec.tint ?? 'gold'];
    c.beginPath();
    c.roundRect(0, 0, W, H, 64);
    c.fill();
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    this.rects = [];
    // always a way out
    this.button({ id: 'xr-exit', x: W - PAD - 150, y: 36, w: 160, h: 74 }, 'Exit', 'rgba(255,255,255,0.42)', INK, 40);
    this.button({ id: 'fold', x: W - PAD - 330, y: 36, w: 160, h: 74 }, 'Hide', 'rgba(255,255,255,0.42)', INK, 40);

    let y = PAD;
    if (spec.eyebrow) {
      c.font = `600 42px ${BODY}`;
      c.fillStyle = INK;
      c.fillText(spec.eyebrow, PAD, y + 18);
      y += 66;
    }
    c.fillStyle = INK;
    c.font = `800 78px ${SANS}`;
    for (const l of title) {
      c.fillText(l, PAD, y + 45);
      y += 90;
    }
    c.font = `500 46px ${BODY}`;
    for (const para of body) {
      for (const l of para) {
        c.fillText(l, PAD, y + 30);
        y += 56;
      }
      y += 22;
    }
    y += 18;
    const bw = (inner - (cols - 1) * 20) / cols;
    spec.buttons.forEach((b, i) => {
      const alone = i === spec.buttons.length - 1 && i % cols === 0;
      const r: Rect = {
        id: b.id,
        x: PAD + (i % cols) * (bw + 20),
        y: y + Math.floor(i / cols) * (BH + 20),
        w: alone ? inner : bw,
        h: BH,
      };
      const [bg, fg] = KINDS[b.kind ?? 'line'];
      this.button(r, b.label, bg, fg, 48);
    });
    this.upload(resize);
  }
}
