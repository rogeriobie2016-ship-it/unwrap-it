// Everything a gift carries travels inside the link itself, after the #. Browsers never send that part
// to a server, so there is no database, no account and nothing to expire.
//
//   #gift=…    a wrapped gift: which one, the letter, the names and the chain so far
//   #thanks=…  a thank-you card going back to the sender
//   #wish=…    an absurd wishlist
//
// Photos and voice do NOT fit in a link. They are shared as files (see media.ts), and the link only
// carries a note saying "look in the chat too".
import { giftById } from './gifts/bank';
import { checkSong } from './songs';

export const LIMITS = { name: 24, letter: 400, trail: 12, wishes: 20 };

export interface GiftLink {
  gift: string;
  from: string;
  to: string;
  letter: string;
  /** Hide the sender's name until the receiver says thank you. Hidden by the app, not encrypted. */
  secret: boolean;
  chain: string;
  /** 1 for the first gift of a chain, then 2, 3… */
  link: number;
  /** First names of the people who sent the earlier gifts. '' is somebody who stayed secret. */
  trail: string[];
  /** The sender also has files to share in the chat. */
  photo: boolean;
  voice: boolean;
  /** A short code for the song that plays with it (see songs.ts). '' when there is none. */
  song: string;
}

export interface ThanksLink {
  gift: string;
  from: string;
  to: string;
  letter: string;
  link: number;
  photo: boolean;
  voice: boolean;
}

export interface WishLink {
  name: string;
  gifts: string[];
}

export type Route =
  | { kind: 'home' }
  | { kind: 'gift'; data: GiftLink }
  | { kind: 'thanks'; data: ThanksLink }
  | { kind: 'wish'; data: WishLink }
  | { kind: 'lost' };

export function toBase64Url(text: string): string {
  let bin = '';
  for (const byte of new TextEncoder().encode(text)) bin += String.fromCharCode(byte);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromBase64Url(code: string): string {
  const bin = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** Cuts by character, not by UTF-16 unit, so an emoji at the limit is never split in half. */
export function clip(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  return Array.from(value.replace(/\r\n?/g, '\n').trim()).slice(0, max).join('');
}
const name = (v: unknown) => clip(v, LIMITS.name).replace(/\s+/g, ' ');
const count = (v: unknown) => Math.min(9999, Math.max(1, Math.floor(Number(v)) || 1));

const link = (base: string, kind: string, data: object) => `${base}#${kind}=${toBase64Url(JSON.stringify(data))}`;

export function giftUrl(base: string, g: GiftLink): string {
  return link(base, 'gift', {
    g: g.gift,
    f: name(g.from),
    t: name(g.to),
    l: clip(g.letter, LIMITS.letter),
    c: g.chain,
    n: g.link,
    p: g.trail.map(name).slice(-LIMITS.trail),
    ...(g.secret && { s: 1 }),
    ...(g.photo && { i: 1 }),
    ...(g.voice && { v: 1 }),
    ...(checkSong(g.song) && { m: g.song }),
  });
}

export function thanksUrl(base: string, t: ThanksLink): string {
  return link(base, 'thanks', {
    g: t.gift,
    f: name(t.from),
    t: name(t.to),
    l: clip(t.letter, LIMITS.letter),
    n: t.link,
    ...(t.photo && { i: 1 }),
    ...(t.voice && { v: 1 }),
  });
}

export function wishUrl(base: string, w: WishLink): string {
  return link(base, 'wish', { f: name(w.name), w: w.gifts.slice(0, LIMITS.wishes) });
}

/** Reads a link somebody sent. The content is untrusted: everything is checked, cut to size and shown as plain text. */
export function parseHash(hash: string): Route {
  const m = /^#(gift|thanks|wish)=([\w-]+)/.exec(hash);
  if (!m) return /^#(gift|thanks|wish)\b/.test(hash) ? { kind: 'lost' } : { kind: 'home' };
  try {
    const d = JSON.parse(fromBase64Url(m[2]!)) as Record<string, unknown>;
    if (m[1] === 'wish') {
      const gifts = (Array.isArray(d.w) ? d.w : []).filter((id): id is string => !!giftById(id));
      if (gifts.length === 0) return { kind: 'lost' };
      return { kind: 'wish', data: { name: name(d.f), gifts: [...new Set(gifts)].slice(0, LIMITS.wishes) } };
    }
    if (!giftById(d.g)) return { kind: 'lost' };
    const common = {
      gift: d.g as string,
      from: name(d.f),
      to: name(d.t),
      letter: clip(d.l, LIMITS.letter),
      link: count(d.n),
      photo: d.i === 1,
      voice: d.v === 1,
    };
    if (m[1] === 'thanks') return { kind: 'thanks', data: common };
    return {
      kind: 'gift',
      data: {
        ...common,
        secret: d.s === 1,
        song: checkSong(d.m),
        chain: typeof d.c === 'string' && /^[a-z0-9]{4,16}$/.test(d.c) ? d.c : newChainId(),
        trail: (Array.isArray(d.p) ? d.p : []).map(name).slice(-LIMITS.trail),
      },
    };
  } catch {
    return { kind: 'lost' };
  }
}

export function newChainId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => (b % 36).toString(36)).join('');
}

/** What the next link of the same chain starts from, once this gift is unwrapped. */
export function nextInChain(g: GiftLink): Pick<GiftLink, 'chain' | 'link' | 'trail'> {
  return {
    chain: g.chain,
    link: g.link + 1,
    trail: [...g.trail, g.secret ? '' : g.from].slice(-LIMITS.trail),
  };
}
