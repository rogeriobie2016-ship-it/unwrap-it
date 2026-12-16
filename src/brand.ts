// Scout House's identity, taken from scouthouse.com: the wordmark, the flat colors that take turns behind
// the page, heavy capitals and the wavy star.
export const HOUSE = 'Scout House';
export const EVENT = 'Scout House Christmas';

export const BRAND = {
  gold: '#c6a32a',
  green: '#66b964',
  pink: '#c4527d',
  blue: '#6479b9',
  ink: '#000000',
  paper: '#ffffff',
} as const;
export type Tint = 'gold' | 'green' | 'pink' | 'blue';

export const SANS = '"Inter Variable", system-ui, sans-serif';

/** The wordmark is 594.8 wide and 59.8 tall. */
export const LOGO = { w: 594.8, h: 59.8, paths: [
  "M350,26.4h-31.2V1.1h-5.8v57.5h5.8v-26.9h31.2v26.9h5.8V1.1h-5.8v25.2h0ZM401.5.2c-8.3,0-15.4,2.9-21.1,8.7-5.8,5.8-8.6,12.8-8.6,21.1s2.9,15.3,8.6,21.1,12.8,8.7,21.1,8.7,15.4-2.9,21.1-8.7,8.6-12.8,8.6-21.1-2.9-15.3-8.6-21.1c-5.8-5.8-12.8-8.7-21.1-8.7ZM418.6,47c-4.6,4.7-10.3,7-17.1,7s-12.5-2.3-17.1-7-6.9-10.4-6.9-17.1,2.3-12.4,6.9-17.1,10.3-7,17.1-7,12.5,2.3,17.1,7c4.6,4.7,6.9,10.4,6.9,17.1s-2.3,12.4-6.9,17.1ZM483.4,39.1c0,4.6-1.4,8.2-4.1,10.9s-6.6,4-11.5,4-8.8-1.3-11.5-4-4.1-6.3-4.1-10.9V1.1h-5.8v38c0,6.2,2,11.2,5.9,15,3.9,3.7,9.1,5.6,15.5,5.6s11.5-1.9,15.5-5.6c3.9-3.7,5.9-8.7,5.9-15V1.1h-5.8v38h0ZM543.1,36.1c-.5-.9-1.4-1.8-2.5-2.7-1.2-.9-2.2-1.6-3-2.1s-2.1-1.1-3.8-1.8c-1.7-.7-3-1.2-3.9-1.5s-2.4-.8-4.5-1.5c-4.5-1.5-7.8-2.9-9.8-4.4-2-1.4-3-3.6-3-6.4s1.1-5.6,3.3-7.3,5.1-2.6,8.6-2.6c6.8,0,11.5,3.2,14.1,9.5l4.8-2.7c-1.6-3.6-4-6.6-7.3-8.9-3.3-2.3-7.2-3.5-11.7-3.5s-9.2,1.4-12.6,4.2c-3.4,2.8-5.1,6.7-5.1,11.6s2.2,8.8,6.6,11.4c1.9,1.2,5.9,2.8,11.8,4.8,5,1.6,8.7,3.2,10.8,4.8,2.2,1.5,3.3,3.8,3.3,6.8s-1.2,5.6-3.6,7.5-5.7,2.8-10,2.8-8-1-10.8-3-4.7-4.8-5.8-8.3l-4.9,2.9c1.5,4.4,4.1,7.8,7.8,10.3,3.8,2.5,8.3,3.7,13.5,3.7s10.5-1.5,14-4.4,5.3-6.8,5.3-11.7-.2-2.9-.6-4.2-.9-2.4-1.4-3.3h.4ZM566.8,53.2v-20.9h25.5v-5.4h-25.5V6.6h27.5V1.1h-33.3v57.5h33.7v-5.4s-27.9,0-27.9,0Z",
  "M25.9,24.3c-9-2.7-10.4-4.5-10.4-7.1s2-4.4,6.2-4.4,8,2.6,9.9,6.7l11.1-6.5C38.5,4.5,31.1,0,21.7,0S2.4,6.4,2.4,17.5s8.4,15.1,16.9,17.5c8.6,2.4,11.9,3.8,11.9,7.3s-1.6,4.7-7.8,4.7-10-3.2-12.1-8L0,45.6c3.2,8.5,10.9,14.2,23,14.2s21.4-6.6,21.4-17.7-9.8-15.2-18.5-17.8ZM84.6,12.8c5.8,0,10.8,2.6,13.3,7.1l11.3-6.6c-5-8.1-14.2-13.3-24.6-13.3-17.4,0-30,13-30,29.9s12.6,29.9,29.9,29.9,19.7-5.2,24.7-13.3l-11.3-6.6c-2.5,4.4-7.5,7.1-13.3,7.1-10.2,0-16.8-6.8-16.8-17.1s6.6-17.1,16.8-17.1h0ZM148.6,0c-16.5,0-29.9,13-29.9,29.9s13.4,29.9,29.9,29.9,29.9-13,29.9-29.9S165.1,0,148.6,0ZM148.6,47c-9.4,0-16.8-6.8-16.8-17.1s7.4-17.1,16.8-17.1,16.8,6.8,16.8,17.1-7.4,17.1-16.8,17.1ZM223.3,39c0,4.4-2.1,8-9,8s-9-3.7-9-8V1.1h-13.1v39c0,12.3,9.5,19.7,22.2,19.7s22.2-7.4,22.2-19.7V1.1h-13.1v37.8h-.2ZM250,1.1v12.7h14.8v44.9h13.1V13.8h14.8V1.1h-42.7,0Z",
] };

export function drawLogo(c: CanvasRenderingContext2D, x: number, y: number, width: number, color: string, align: 'left' | 'center' | 'right' = 'left') {
  const k = width / LOGO.w;
  c.save();
  c.translate(x - (align === 'center' ? width / 2 : align === 'right' ? width : 0), y);
  c.scale(k, k);
  c.fillStyle = color;
  for (const d of LOGO.paths) c.fill(new Path2D(d), 'evenodd');
  c.restore();
}

export function logoSvg(): SVGSVGElement {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${LOGO.w} ${LOGO.h}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', HOUSE);
  for (const d of LOGO.paths) {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    p.setAttribute('fill', 'currentColor');
    p.setAttribute('fill-rule', 'evenodd');
    svg.append(p);
  }
  return svg;
}

/** The eight soft points of their star, as an outline around 0,0. */
export function wavyStar(radius: number, steps = 128): [number, number][] {
  return Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    const r = radius * (0.83 + 0.17 * Math.sign(Math.cos(a * 8)) * Math.abs(Math.cos(a * 8)) ** 0.8);
    return [Math.sin(a) * r, Math.cos(a) * r];
  });
}
