// The communal coefficients of 2026, generated from the canton's page "Coefficients et barèmes"
// (ne-na-tariff-coefficients-baremes-page, table "Années 2024 à 2026", column 2026) by
// scripts/ne-communes.mjs (--check compares them with the page). Spot values read on the page.
import { describe, expect, it } from 'vitest';
import { communeByRef, communesFor, foldName, slugOf } from '../src/index.js';

describe('communes', () => {
  const all = communesFor(2026).value;

  it('24 communes, each number and name once', () => {
    expect(all).toHaveLength(24);
    expect(new Set(all.map((c) => c.bfs)).size).toBe(24);
    expect(new Set(all.map((c) => foldName(c.name))).size).toBe(24);
    for (const c of all) {
      expect(c.bfs, c.name).toBeGreaterThan(6400);
      expect(c.bfs, c.name).toBeLessThan(6600);
      expect(Number.isInteger(c.rate / 100), c.name).toBe(true);
      expect(c.rate, c.name).toBeGreaterThanOrEqual(6_300);
      expect(c.rate, c.name).toBeLessThanOrEqual(7_900);
    }
  });

  it('spot values', () => {
    const rate = (name: string) => communeByRef(2026, name)?.rate;
    expect(rate('Neuchâtel')).toBe(6_500);
    expect(rate('La Chaux-de-Fonds')).toBe(7_500);
    expect(rate('Le Locle')).toBe(6_900);
    expect(rate('Milvignes')).toBe(6_300);
    expect(rate('Les Verrières')).toBe(7_900);
    expect(rate('Cressier (NE)')).toBe(7_700);
    // The canton's page says 72 % for 2026; the federal calculator still has 75 %.
    expect(rate('Le Cerneux-Péquignot')).toBe(7_200);
  });

  it('Laténa is one commune since 1 January 2025; the four it joined are gone', () => {
    expect(communeByRef(2026, 6513)).toEqual({ bfs: 6513, name: 'Laténa', rate: 6_800 });
    for (const old of ['Hauterive', 'Saint-Blaise', 'Enges', 'La Tène']) {
      expect(communeByRef(2026, old), old).toBeUndefined();
    }
  });

  it('is found by number, name or slug, accents and case aside', () => {
    expect(communeByRef(2026, 'la chaux de fonds')?.bfs).toBe(6421);
    expect(communeByRef(2026, slugOf('La Côte-aux-Fées'))?.bfs).toBe(6504);
    expect(communeByRef(2026, 6458)?.name).toBe('Neuchâtel');
    expect(communeByRef(2026, 'Fribourg')).toBeUndefined();
  });
});
