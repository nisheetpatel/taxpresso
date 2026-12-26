// Jura's communes of 2026, read from the canton's table by scripts/ju-communes.mjs, against the
// federal calculator's rates for the same year (test/golden/estv/ju-2026.json).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STATE_RATE_2026 } from '../src/2026/tariffs.js';
import { COMMUNES_2026 } from '../src/2026/communes.js';
import { catholicRate, communeByRef } from '../src/communes.js';

interface Rate {
  canton: number;
  commune: number;
  reformed: number;
  catholic: number;
}
const golden = JSON.parse(
  readFileSync(new URL('../../../test/golden/estv/ju-2026.json', import.meta.url), 'utf8'),
) as { rates: { bfs: number; name: string; income: Rate; wealth: Rate }[] };

describe('Jura’s communes of 2026', () => {
  it('are the federal calculator’s, with the same rates', () => {
    const { communes, reformed } = COMMUNES_2026.value;
    expect(communes).toHaveLength(51);
    expect(communes.map((c) => c.bfs)).toEqual(golden.rates.map((r) => r.bfs));
    for (const { bfs, name, income, wealth } of golden.rates) {
      const commune = communeByRef(2026, bfs)!;
      expect(commune.rate, name).toBe(income.commune);
      // The table's first or only church rate of a commune is the one the calculator takes.
      expect(catholicRate(commune, commune.parts?.[0]?.name) as number, name).toBe(
        Math.round(income.catholic * 100),
      );
      expect(reformed, name).toBe(Math.round(income.reformed * 100));
      expect(STATE_RATE_2026.value, name).toBe(income.canton);
      expect(wealth, name).toEqual(income);
    }
  });

  it('asks which former commune when the Catholic rate differs inside a merged one', () => {
    const sorne = communeByRef(2026, 'haute sorne')!;
    expect(sorne.rate).toBe(210);
    expect(sorne.parts?.map((p) => p.name)).toEqual([
      'Haute-Sorne',
      'Courfaivre',
      'Glovelier',
      'Sceut',
      'Soulce',
      'Undervelier',
    ]);
    expect(catholicRate(sorne)).toBe('part');
    expect(catholicRate(sorne, 'Glovelier')).toBe(750);
    expect(catholicRate(sorne, 'Bassecourt')).toBe('part');
    // One rate for all: nothing to ask.
    const delemont = communeByRef(2026, 'Delémont')!;
    expect(delemont.parts).toBeUndefined();
    expect(catholicRate(delemont)).toBe(640);
  });

  it('has Moutier, which joined the canton on 1 January 2026', () => {
    expect(communeByRef(2026, 'Moutier')).toMatchObject({ bfs: 6831, rate: 230, catholic: 904 });
  });
});
