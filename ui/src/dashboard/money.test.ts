// One way to write money, in every language of the dashboard: "CHF 7’258.50", centimes only when
// there are some, a true minus sign before the figure. Two formats on one screen read as two numbers.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { aboutFrancs, chf, chfColumn, francs, parseFrancs, roughFrancs } from './money';

const NB = String.fromCharCode(0xa0);

describe('money', () => {
  it('writes an amount the Swiss way, centimes only when there are some', () => {
    expect(chf(725_800)).toBe(`CHF${NB}7’258`);
    expect(chf(612_740)).toBe(`CHF${NB}6’127.40`);
    expect(chf(123_456_705)).toBe(`CHF${NB}1’234’567.05`);
    expect(chf(0)).toBe(`CHF${NB}0`);
    expect(chf(99_999)).toBe(`CHF${NB}999.99`);
  });

  it('puts a true minus sign before the figure, never glued to CHF', () => {
    expect(chf(-513_800)).toBe(`CHF${NB}−5’138`);
    expect(chf(-5)).toBe(`CHF${NB}−0.05`);
    expect(francs(-49)).toBe(`CHF${NB}0`);
  });

  it('keeps the centimes in a column of amounts, so the figures line up', () => {
    expect(chfColumn(725_800)).toBe(`CHF${NB}7’258.00`);
    expect(chfColumn(-513_805)).toBe(`CHF${NB}−5’138.05`);
  });

  it('rounds to the franc, to CHF 10 and to CHF 100', () => {
    expect(francs(894_350)).toBe(`CHF${NB}8’944`);
    expect(aboutFrancs(181_600)).toBe(`CHF${NB}1’820`);
    expect(roughFrancs(894_350)).toBe(`CHF${NB}8’900`);
  });

  it('reads back what it writes', () => {
    expect(parseFrancs(chf(9_500_000))).toBe(95_000);
  });

  it('is the only place of the dashboard that writes money', () => {
    const dir = path.join(import.meta.dirname);
    const others = readdirSync(dir)
      .filter((f) => /\.tsx?$/.test(f) && !f.includes('.test.') && f !== 'money.ts')
      .filter((f) => readFileSync(path.join(dir, f), 'utf8').includes("style: 'currency'"));
    expect(others).toEqual([]);
  });
});
