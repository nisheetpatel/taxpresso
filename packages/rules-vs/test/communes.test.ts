// The communes of Valais (src/2026/communes.ts), generated from the federal calculator's own data by
// scripts/vs-communes.mjs: all 122, each with the coefficient and the index of its scale.
import { describe, expect, it } from 'vitest';
import { communeByBfs, communesFor, slugOf } from '../src/index.js';

const { value: communes, source } = communesFor(2026);

describe('the communes of 2026', () => {
  it('are 122, each once, in order of their number', () => {
    expect(communes).toHaveLength(122);
    expect(new Set(communes.map((c) => c.bfs)).size).toBe(122);
    expect(new Set(communes.map((c) => slugOf(c.name))).size).toBe(122);
    expect(communes.map((c) => c.bfs)).toEqual(communes.map((c) => c.bfs).sort((a, b) => a - b));
    expect(source).toMatch(/ch-na-simulateur-fiscal/);
  });

  it('keep to the law: a coefficient of 1 to 1.5, an indexation of at most 176 %', () => {
    for (const c of communes) {
      expect(c.coefficient, c.name).toBeGreaterThanOrEqual(100);
      expect(c.coefficient, c.name).toBeLessThanOrEqual(150);
      expect(c.index, c.name).toBeGreaterThanOrEqual(110);
      expect(c.index, c.name).toBeLessThanOrEqual(176);
    }
  });

  it('two with the same coefficient can index the scale differently', () => {
    const same = communes.filter((c) => c.coefficient === communeByBfs(2026, 6266)!.coefficient);
    expect(new Set(same.map((c) => c.index)).size).toBeGreaterThan(1);
  });

  it('are found by their federal number', () => {
    expect(communeByBfs(2026, 6266)).toMatchObject({ name: 'Sion', coefficient: 110, index: 176 });
    expect(communeByBfs(2026, 5586)).toBeUndefined();
  });
});
