// The 80 political communes and their multipliers, written by scripts/tg-communes.mjs from what the
// Federal Tax Administration's calculator holds for 2026 (ch-na-simulateur-fiscal; the canton's own
// table couldn't be fetched, docs/sources/tg/NOTES.md, Gaps). Percent of the einfache Steuer.
import { describe, expect, it } from 'vitest';
import { communeByBfs, communesFor, slugOf } from '../src/index.js';

describe('communes', () => {
  const all = communesFor(2026).value;

  it('80 political communes, each number and each name once, whole percents', () => {
    expect(all).toHaveLength(80);
    expect(new Set(all.map((c) => c.bfs)).size).toBe(80);
    expect(new Set(all.map((c) => slugOf(c.name))).size).toBe(80);
    for (const c of all) {
      expect(c.bfs, c.name).toBeGreaterThan(4_390);
      expect(c.bfs, c.name).toBeLessThan(4_960);
      for (const rate of [c.rate, c.reformed, c.catholic]) {
        expect(Number.isInteger(rate), c.name).toBe(true);
      }
      expect(c.rate, c.name).toBeGreaterThan(7_000);
      expect(c.rate, c.name).toBeLessThan(20_000);
      expect(c.reformed, c.name).toBeGreaterThan(500);
      expect(c.catholic, c.name).toBeGreaterThan(500);
    }
  });

  it('some communes and their church rates', () => {
    expect(communeByBfs(2026, 4566)).toEqual({
      bfs: 4566,
      name: 'Frauenfeld',
      rate: 14_200,
      reformed: 1_600,
      catholic: 1_600,
    });
    expect(communeByBfs(2026, 4671)).toMatchObject({
      name: 'Kreuzlingen',
      rate: 13_600,
      reformed: 1_600,
      catholic: 1_500,
    });
    expect(communeByBfs(2026, 4643)).toMatchObject({ name: 'Bottighofen', rate: 10_300 });
    expect(communeByBfs(2026, 4401)).toMatchObject({ name: 'Arbon', rate: 17_500 });
    expect(communeByBfs(2026, 261)).toBeUndefined();
  });

  it('fails closed for another year', () => {
    expect(() => communesFor(2025)).toThrow(RangeError);
  });
});
