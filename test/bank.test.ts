import { describe, expect, it } from 'vitest';
import { GIFTS } from '../src/gifts/bank';
import { hasModel } from '../src/gifts/models';
import { LIMITS } from '../src/links';
import { Bag, BASE_ODDS, oddsFor, rollRarity } from '../src/rng';

describe('the gift bank', () => {
  it('has at least 30 gifts, each with its own id and its own sculpture', () => {
    expect(GIFTS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(GIFTS.map((g) => g.id)).size).toBe(GIFTS.length);
    expect(GIFTS.filter((g) => !hasModel(g.id)).map((g) => g.id)).toEqual([]);
  });

  it('has card messages that fit in a link', () => {
    for (const g of GIFTS) expect(g.card.length, g.id).toBeLessThanOrEqual(LIMITS.letter);
  });
});

describe('the lootbox', () => {
  it('splits 55 / 35 / 10', () => {
    const tally = { common: 0, rare: 0, legendary: 0 };
    for (let i = 0; i < 1000; i++) tally[rollRarity(BASE_ODDS, (i + 0.5) / 1000)]++;
    expect(tally).toEqual({ common: 550, rare: 350, legendary: 100 });
  });

  it('gets weirder when asked, and never goes back to common after the second time', () => {
    expect(oddsFor(1).legendary).toBeGreaterThan(oddsFor(0).legendary);
    expect(oddsFor(2).legendary).toBeGreaterThan(oddsFor(1).legendary);
    for (let i = 0; i < 100; i++) expect(rollRarity(oddsFor(2), i / 100)).not.toBe('common');
  });

  it('repeats nothing until a rarity runs out, then keeps going', () => {
    const bag = new Bag();
    const commons = GIFTS.filter((g) => g.rarity === 'common').length;
    const first = Array.from({ length: commons }, () => bag.roll(0, () => 0).id);
    expect(new Set(first).size).toBe(commons);
    expect(bag.roll(0, () => 0).rarity).toBe('common');
  });
});
