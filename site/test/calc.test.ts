import { describe, expect, it } from 'vitest';
import { EXAMPLE } from '../src/three-a-example.ts';
import { chf, grouped } from '../calc/francs.ts';
import { answer, CODES, communes, everywhere, mainCommune } from '../calc/engine.ts';

describe('the pillar 3a page: sums', () => {
  it('offers the twelve cantons, each with its main town among its communes', () => {
    expect(CODES).toHaveLength(12);
    for (const c of CODES)
      expect(
        communes(c).map((x) => x.slug),
        c,
      ).toContain(mainCommune(c));
  });

  it('gives a tax and a saving for ordinary households in every canton', () => {
    const homes = [
      { salaries: [100_000], children: 0 },
      { salaries: [60_000], children: 2 },
      { salaries: [90_000, 0], children: 1 },
      { salaries: [120_000, 70_000], children: 3 },
      { salaries: [250_000], children: 0 },
    ];
    const missing: string[] = [];
    for (const canton of CODES)
      for (const home of homes) {
        const a = answer({ canton, ...home });
        if (!a || a.saving < 0 || a.saving >= a.room || a.tax < a.saving)
          missing.push(
            `${canton} ${home.salaries.join('+')} ${home.children}: ${JSON.stringify(a)}`,
          );
      }
    expect(missing).toEqual([]);
  });

  it('counts one limit per person who earns', () => {
    const one = answer({ canton: 'GE', salaries: [100_000], children: 0 })!;
    expect(one.room).toBe(7258);
    expect(answer({ canton: 'GE', salaries: [100_000, 0], children: 0 })!.room).toBe(7258);
    expect(answer({ canton: 'GE', salaries: [100_000, 80_000], children: 0 })!.room).toBe(14_516);
  });

  it('compares the cantons, least tax first, and keeps the chosen commune', () => {
    const rows = everywhere({ canton: 'ZG', salaries: [100_000], children: 0 });
    expect(rows).toHaveLength(12);
    expect(rows.map((r) => r.tax)).toEqual(rows.map((r) => r.tax).toSorted((a, b) => a - b));
    expect(rows[0]!.canton).toBe('ZG');
  });

  it('leaves out the cantons where the law leaves a point open, instead of guessing', () => {
    // Aargau just above a step of its deduction for low incomes; Vaud near its legal maximum.
    expect(answer({ canton: 'AG', salaries: [35_000], children: 0 })).toBeUndefined();
    const rows = everywhere({ canton: 'GE', salaries: [500_000], children: 0 });
    expect(rows.map((r) => r.canton)).not.toContain('VD');
    expect(rows).toHaveLength(11);
  });

  it('never asks more tax for less salary, nor saves more than is paid in', () => {
    const wrong: string[] = [];
    for (const canton of CODES) {
      let before = 0;
      for (let salary = 20_000; salary <= 300_000; salary += 5000) {
        const a = answer({ canton, salaries: [salary], children: 0 });
        if (!a) continue;
        if (a.tax < before || a.saving < 0 || a.saving > a.room / 2)
          wrong.push(`${canton} ${salary}: ${JSON.stringify(a)}`);
        before = a.tax;
      }
    }
    expect(wrong).toEqual([]);
  });

  it('matches the example written in the page', () => {
    const rows = everywhere({ canton: 'GE', salaries: [EXAMPLE.salary], children: 0 });
    expect(rows.map(({ canton, tax, saving }) => ({ canton, tax, saving }))).toEqual(EXAMPLE.rows);
    expect(rows.every((r) => r.room === EXAMPLE.room)).toBe(true);
  });

  it('writes francs one way', () => {
    expect([0, 999, 7258, 100_000, 1_234_567].map(grouped)).toEqual([
      '0',
      '999',
      '7\u2019258',
      '100\u2019000',
      '1\u2019234\u2019567',
    ]);
    expect(chf(2266)).toBe('CHF\u00a02\u2019266');
  });
});
