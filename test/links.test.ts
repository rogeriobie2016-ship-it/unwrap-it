import { describe, expect, it } from 'vitest';
import { fromBase64Url, giftUrl, LIMITS, nextInChain, parseHash, thanksUrl, toBase64Url, wishUrl, type GiftLink } from '../src/links';

const BASE = 'https://example.test/';
const gift: GiftLink = {
  gift: 'sir-lasagna',
  from: 'Otávio',
  to: 'Ana',
  letter: 'Olá! 🎁\nFeliz Natal, ação e coração.',
  secret: false,
  chain: 'abc12345',
  link: 1,
  trail: [],
  photo: false,
  voice: false,
  song: '',
};
const hash = (url: string) => new URL(url).hash;
const read = (url: string) => {
  const r = parseHash(hash(url));
  if (r.kind !== 'gift') throw new Error(r.kind);
  return r.data;
};

describe('gift links', () => {
  it('survives a round trip with accents, emoji and line breaks', () => {
    expect(read(giftUrl(BASE, gift))).toEqual(gift);
    const full = { ...gift, secret: true, photo: true, voice: true, link: 7, trail: ['Bia', '', 'João'], song: 'mariah' };
    expect(read(giftUrl(BASE, full))).toEqual(full);
  });

  it('uses only characters that chat apps keep inside a link', () => {
    expect(giftUrl(BASE, gift)).toMatch(/^https:\/\/example\.test\/#gift=[\w-]+$/);
  });

  it('stays short enough to send even when everything is full', () => {
    const big = { ...gift, from: 'M'.repeat(99), to: 'M'.repeat(99), letter: 'm'.repeat(9999), trail: Array(40).fill('M'.repeat(99)), song: `y.list.${'L'.repeat(64)}` };
    expect(giftUrl(BASE, big).length).toBeLessThan(1500);
    expect(read(giftUrl(BASE, big)).trail).toHaveLength(LIMITS.trail);
  });

  it('never cuts an emoji in half', () => {
    const data = read(giftUrl(BASE, { ...gift, letter: '🎁'.repeat(LIMITS.letter + 5) }));
    expect(Array.from(data.letter)).toHaveLength(LIMITS.letter);
    expect(data.letter.endsWith('🎁')).toBe(true);
  });
});

describe('the chain', () => {
  it('counts up, keeps its id and remembers who passed it on', () => {
    let g = gift;
    for (const [from, to] of [['Ana', 'Bia'], ['Bia', 'Caio']] as const) g = read(giftUrl(BASE, { ...gift, ...nextInChain(g), from, to }));
    expect(g).toMatchObject({ chain: 'abc12345', link: 3, trail: ['Otávio', 'Ana'], from: 'Bia' });
  });

  it('does not leak a secret sender to the next person', () => {
    const next = nextInChain({ ...gift, secret: true });
    expect(next.trail).toEqual(['']);
    expect(fromBase64Url(hash(giftUrl(BASE, { ...gift, ...next, from: 'Ana' })).slice(6))).not.toContain('Otávio');
  });
});

describe('links that arrive broken or hostile', () => {
  it('treats no hash, or somebody else’s hash, as home', () => {
    expect(parseHash('').kind).toBe('home');
    expect(parseHash('#section-2').kind).toBe('home');
  });

  it('says so when the link was cut off', () => {
    const h = hash(giftUrl(BASE, gift));
    expect(parseHash(h.slice(0, h.length - 9)).kind).toBe('lost');
    expect(parseHash('#gift=').kind).toBe('lost');
    expect(parseHash('#gift=%%%').kind).toBe('lost');
  });

  it('rejects unknown gifts and repairs wrong types', () => {
    const make = (d: unknown) => parseHash(`#gift=${toBase64Url(JSON.stringify(d))}`);
    expect(make({ g: 'nope' }).kind).toBe('lost');
    expect(make({ g: 'constructor' }).kind).toBe('lost');
    expect(make(null).kind).toBe('lost');
    const r = make({ g: 'pet-rock', f: { a: 1 }, t: 5, l: ['x'], n: -4, p: 'abc', c: '<script>', m: 'https://evil.test' });
    expect(r).toMatchObject({ kind: 'gift', data: { from: '', to: '', letter: '', link: 1, trail: [], song: '' } });
    if (r.kind === 'gift') expect(r.data.chain).toMatch(/^[a-z0-9]{8}$/);
  });
});

describe('thanks and wishlists', () => {
  it('brings a thank-you back', () => {
    const t = { gift: 'pet-rock', from: 'Ana', to: 'Otávio', letter: 'Obrigada!', link: 4, photo: true, voice: false };
    expect(parseHash(hash(thanksUrl(BASE, t)))).toEqual({ kind: 'thanks', data: t });
  });

  it('drops unknown and repeated wishes', () => {
    const r = parseHash(hash(wishUrl(BASE, { name: 'Ana', gifts: ['pet-rock', 'nope', 'pet-rock', 'lone-sock'] })));
    expect(r).toEqual({ kind: 'wish', data: { name: 'Ana', gifts: ['pet-rock', 'lone-sock'] } });
  });
});
