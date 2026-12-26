// The scales against the federal calculator's own cases for Delémont (test/golden/estv/ju-2026.json,
// recorded by scripts/estv-cantons-golden.mjs): from a taxable income and a taxable wealth, the
// State's and the commune's tax. It rounds the simple tax to whole francs before multiplying it, so a
// difference of one franc of simple tax (2.85 for the State) is its rounding.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import {
  INCOME_FAMILY_2026,
  INCOME_SINGLE_2026,
  STATE_RATE_2026,
  WEALTH_2026,
} from '../src/2026/tariffs.js';
import { incomeTax, wealthTax } from '../src/tariff.js';

interface Case {
  household: string;
  income: number;
  wealth: number;
  estv: Record<string, number>;
}
const golden = JSON.parse(
  readFileSync(new URL('../../../test/golden/estv/ju-2026.json', import.meta.url), 'utf8'),
) as { capital: { bfs: number }; cases: Case[] };

/** The recorder's households taxed on the family scale: married, and a single parent. */
const FAMILIES = new Set(['married', 'married2', 'marriedReformed', 'single1']);

it('gives the federal calculator’s taxes in Delémont, to a franc of simple tax', () => {
  const state = STATE_RATE_2026.value;
  const delemont = 190;
  const wrong: string[] = [];
  for (const c of golden.cases) {
    const scale = (FAMILIES.has(c.household) ? INCOME_FAMILY_2026 : INCOME_SINGLE_2026).value;
    const ours = {
      IncomeTaxCanton: [incomeTax(scale, c.income * 100, state), state],
      IncomeTaxCity: [incomeTax(scale, c.income * 100, delemont), delemont],
      FortuneTaxCanton: [wealthTax(WEALTH_2026.value, c.wealth * 100, state), state],
      FortuneTaxCity: [wealthTax(WEALTH_2026.value, c.wealth * 100, delemont), delemont],
    };
    for (const [name, [centimes = 0, rate = 0]] of Object.entries(ours)) {
      const theirs = c.estv[name] ?? 0;
      if (Math.abs(centimes / 100 - theirs) > rate / 100 + 0.5)
        wrong.push(`${c.household} ${c.income} ${c.wealth} ${name}: ${centimes / 100}, ${theirs}`);
    }
  }
  expect(golden.cases.length).toBeGreaterThan(150);
  expect(wrong).toEqual([]);
});
