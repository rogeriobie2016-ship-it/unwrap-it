// The lootbox maths. No losing box, no coins, no purchases: just three rarities and the odds below.
import { GIFTS, type Gift, type Rarity } from './gifts/bank';

export type Odds = Record<Rarity, number>;

export const BASE_ODDS: Odds = { common: 55, rare: 35, legendary: 10 };

/** Each "Make it weirder" pulls toward the rarer gifts. */
export function oddsFor(weirder: number): Odds {
  if (weirder <= 0) return BASE_ODDS;
  if (weirder === 1) return { common: 20, rare: 55, legendary: 25 };
  return { common: 0, rare: 50, legendary: 50 };
}

/** Uniform in [0, 1) from the browser's secure generator. */
export function random(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32;
}

export function rollRarity(odds: Odds, r = random()): Rarity {
  const total = odds.common + odds.rare + odds.legendary;
  let x = r * total;
  if ((x -= odds.common) < 0) return 'common';
  if ((x -= odds.rare) < 0) return 'rare';
  return 'legendary';
}

/** Remembers what already came out, so nothing repeats until a rarity runs dry. */
export class Bag {
  private seen = new Set<string>();

  roll(weirder = 0, rand: () => number = random): Gift {
    const rarity = rollRarity(oddsFor(weirder), rand());
    const all = GIFTS.filter((g) => g.rarity === rarity);
    let pool = all.filter((g) => !this.seen.has(g.id));
    if (pool.length === 0) {
      all.forEach((g) => this.seen.delete(g.id));
      pool = all;
    }
    const gift = pool[Math.floor(rand() * pool.length)]!;
    this.seen.add(gift.id);
    return gift;
  }
}
