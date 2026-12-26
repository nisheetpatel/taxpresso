// Neuchâtel against the Federal Tax Administration's own calculator (SPEC.md section 13, item 2):
// test/golden/estv/ne-2026.json holds what swisstaxcalculator.estv.admin.ch holds and computes,
// recorded by scripts/estv-cantons-golden.mjs, a dev tool. Nothing here uses the network.
//
// - `rates`: the cantonal coefficient and each commune's, compared with the engine's table by BFS
//   number (24 communes).
// - `cases`: the taxes of made-up cases in the city of Neuchâtel from a taxable income and wealth
//   given as they are: both scales with the rate of 52 % for families, the coefficients and the
//   rebate per child. Nothing about the deductions.
//
// The calculator answers in whole francs; the engine works to 5 centimes. A figure matches when it
// is within a franc. What differs is pinned below and explained in docs/sources/ne/NOTES.md,
// "Checked against the federal calculator":
// 1. Le Cerneux-Péquignot: 72 % in the canton's own table (ne-na-tariff-coefficients-baremes-page),
//    75 % there. The canton's document is followed.
// 2. The contribution of the recognised churches: 11 % of the base tax and CHF 10 a household there.
//    It is voluntary (ne-2026-tariff-afc-feuille-cantonale p. 25): not a tax, not in the engine.
import { readFileSync } from 'node:fs';
import { ifdParamsFor, ifdTax, Trace, type IfdScale } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { assess, neParamsFor } from '../src/index.js';

interface Rates {
  canton: number;
  commune: number;
  reformed: number;
  catholic: number;
  christCatholic: number;
}
interface Case {
  household: string;
  income: number;
  wealth: number;
  estv: {
    IncomeSimpleTaxCanton: number;
    IncomeSimpleTaxCity: number;
    IncomeTaxCanton: number;
    IncomeTaxCity: number;
    IncomeTaxChurch: number;
    FortuneSimpleTaxCanton: number;
    FortuneSimpleTaxCity: number;
    FortuneTaxCanton: number;
    FortuneTaxCity: number;
    FortuneTaxChurch: number;
    PersonalTax: number;
    IncomeTaxFed: number;
  };
}
interface Golden {
  capital: { bfs: number; name: string };
  rates: { bfs: number; name: string; income: Rates; wealth: Rates }[];
  cases: Case[];
}

const golden = JSON.parse(
  readFileSync(new URL('../../../test/golden/estv/ne-2026.json', import.meta.url), 'utf8'),
) as Golden;
const P = neParamsFor(2026);
const byBfs = new Map(P.communes.value.map((c) => [c.bfs, c]));

/**
 * The household as the engine takes it: the rate of 52 % for a married couple and for a parent
 * living with their child (LCdir art. 40bquater al. 3); the federal scale and its reductions per
 * child: LIFD art. 36. `church`: the percentage of a church's contribution in the calculator.
 */
const HOUSEHOLDS: Record<
  string,
  { family: boolean; church?: 11 | 0; ifd: IfdScale; children: number }
> = {
  single: { family: false, ifd: 'single', children: 0 },
  married: { family: true, ifd: 'married', children: 0 },
  married2: { family: true, ifd: 'married', children: 2 },
  single1: { family: true, ifd: 'parental', children: 1 },
  singleReformed: { family: false, church: 11, ifd: 'single', children: 0 },
  singleCatholic: { family: false, church: 11, ifd: 'single', children: 0 },
  singleChristCatholic: { family: false, church: 0, ifd: 'single', children: 0 },
  marriedReformed: { family: true, church: 11, ifd: 'married', children: 0 },
};

describe('the federal calculator, Neuchâtel 2026', () => {
  it('has every commune by its BFS number, and every coefficient but one', () => {
    const differences: string[] = [];
    expect(golden.rates).toHaveLength(24);
    expect(P.communes.value).toHaveLength(24);
    for (const r of golden.rates) {
      const c = byBfs.get(r.bfs);
      if (!c || c.name !== r.name) {
        differences.push(`${r.name} (BFS ${r.bfs}): ${c ? c.name : 'not'} here`);
        continue;
      }
      // One coefficient for income and wealth (LCdir art. 3).
      expect(r.wealth, r.name).toEqual(r.income);
      expect(r.income.canton * 100, r.name).toBe(P.coefficient.value);
      if (c.rate !== r.income.commune * 100)
        differences.push(
          `${r.name} (BFS ${r.bfs}): ${c.rate / 100} here, ${r.income.commune} there`,
        );
    }
    // Difference 1, the only one: a person at the tax office should confirm it.
    expect(differences).toEqual(['Le Cerneux-Péquignot (BFS 6434): 72 here, 75 there']);
  });

  it('gives the calculator’s taxes in the city of Neuchâtel, to the franc', () => {
    expect(golden.capital).toEqual({ bfs: 6458, name: 'Neuchâtel' });
    expect(golden.cases).toHaveLength(174);
    const differences: string[] = [];
    for (const c of golden.cases) {
      const h = HOUSEHOLDS[c.household]!;
      const e = c.estv;
      const at = `${c.household}, income ${c.income}, wealth ${c.wealth}`;
      const near = (what: string, ours: number, figure: number) => {
        if (Math.abs(ours - figure * 100) >= 100)
          differences.push(
            `${what}, ${at}: engine ${(ours / 100).toFixed(2)}, calculator ${figure}`,
          );
      };
      const x = assess({
        taxYear: 2026,
        commune: golden.capital.bfs,
        family: h.family,
        rebateChildren: h.children,
        incomeItems: [{ code: '1.11', person: 'p1', amount: c.income * 100 }],
        wealthItems: [{ code: '3.1', person: 'p1', amount: c.wealth * 100 }],
      }).taxes;
      near('base tax on income', x.incomeBase.amount, e.IncomeSimpleTaxCanton);
      near('base tax on income (commune)', x.incomeBase.amount, e.IncomeSimpleTaxCity);
      near('cantonal tax on income', x.cantonalIncome.amount, e.IncomeTaxCanton);
      near('communal tax on income', x.communalIncome.amount, e.IncomeTaxCity);
      near('base tax on wealth', x.wealthBase.amount, e.FortuneSimpleTaxCanton);
      near('base tax on wealth (commune)', x.wealthBase.amount, e.FortuneSimpleTaxCity);
      near('cantonal tax on wealth', x.cantonalWealth.amount, e.FortuneTaxCanton);
      near('communal tax on wealth', x.communalWealth.amount, e.FortuneTaxCity);
      // Difference 2: the voluntary contribution, 11 % for the reformed and the Roman Catholic (no
      // rate for the Christian Catholic), and CHF 10 for a household of any of the three churches.
      const share = (h.church ?? 0) * 100;
      near('church, income', (x.incomeBase.amount * share) / 10_000, e.IncomeTaxChurch);
      near('church, wealth', (x.wealthBase.amount * share) / 10_000, e.FortuneTaxChurch);
      if (h.church === undefined && e.PersonalTax !== 0)
        differences.push(`${at}: personal tax there`);
      if (![0, 10].includes(e.PersonalTax)) differences.push(`${at}: another amount`);
    }
    expect(differences).toEqual([]);
  });

  it('ends with the calculator’s federal tax (packages/rules-ch), to the franc', () => {
    const differences: string[] = [];
    const words = { en: 'As given.', fr: 'Tel que donné.', de: 'As given.', it: 'As given.' };
    for (const c of golden.cases) {
      const h = HOUSEHOLDS[c.household]!;
      const taxable = new Trace().line(c.income * 100, words, words);
      const tax = ifdTax(ifdParamsFor(2026), taxable, h.ifd, h.children).tax.amount;
      if (Math.abs(tax - c.estv.IncomeTaxFed * 100) >= 100)
        differences.push(
          `${c.household}, income ${c.income}: engine ${(tax / 100).toFixed(2)}, calculator ${c.estv.IncomeTaxFed}`,
        );
    }
    expect(differences).toEqual([]);
  });
});
