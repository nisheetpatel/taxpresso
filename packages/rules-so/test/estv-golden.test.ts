// Solothurn against the Federal Tax Administration's own calculator (SPEC.md section 13, item 2):
// test/golden/estv/so-2026.json holds what swisstaxcalculator.estv.admin.ch holds and computes,
// recorded by scripts/estv-cantons-golden.mjs, a dev tool. Nothing here uses the network.
//
// - `rates` and `communes`: the multipliers and personal taxes of the 104 communes. The engine's
//   table is written from them (scripts/so-communes.mjs): the canton publishes one, but its site
//   didn't answer (docs/sources/so/NOTES.md). The test pins the three places where two figures
//   differ there, and what the engine takes.
// - `cases`: the taxes of 182 made-up cases in the city of Solothurn from a taxable income and
//   wealth given as they are: the tariffs, which the engine takes from the law, the multipliers, the
//   divisor 1.9, the church tax and the personal tax. Nothing about the deductions.
//
// The calculator answers in whole francs; the engine works to 5 centimes. A figure matches when it
// is within a franc. What differs is pinned below and explained in docs/sources/so/NOTES.md,
// "Checked against the federal calculator":
// 1. From CHF 319,900 the law takes 10.50 % of the whole income (§ 44 Abs. 1); the calculator goes on
//    from the sum of the steps, 33,590.50, one franc more than 10.50 % of 319,900: CHF 1 more.
// 2. The church tax: of a couple with children of several confessions, the calculator gives each
//    spouse's church half; the law gives the children under 16 a third of their own (§ 249 Abs. 3).
//    And it holds two multipliers of the Catholic parish of the city of Solothurn, 21 % on income
//    and 12 % on wealth; the law has one (§ 253), the income's is taken (so-2026-estv-steuerfuss
//    p. 13 gives 21 % for 2025).
import { readFileSync } from 'node:fs';
import { ifdParamsFor, ifdTax, Trace, type IfdScale } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { assess, soParamsFor, type Confession, type Divisor } from '../src/index.js';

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
  communes: {
    bfs: number;
    name: string;
    personal: { none: number; reformed: number; catholic: number; christCatholic: number };
  }[];
}

const golden = JSON.parse(
  readFileSync(new URL('../../../test/golden/estv/so-2026.json', import.meta.url), 'utf8'),
) as Golden;
const P = soParamsFor(2026);
const byBfs = new Map(P.communes.value.map((c) => [c.bfs, c]));

interface Household {
  divisor: Divisor;
  adults: Confession[];
  children: Confession[];
  ifd: IfdScale;
}
const of = (
  divisor: Divisor,
  ifd: IfdScale,
  adults: Confession[],
  children: Confession[] = [],
): Household => ({ divisor, ifd, adults, children });

/** The calculator's households; it asks no confession of the children. */
const HOUSEHOLDS: Record<string, Household> = {
  single: of(10, 'single', ['none']),
  married: of(19, 'married', ['none', 'none']),
  married2: of(19, 'married', ['none', 'none'], ['none', 'none']),
  single1: of(19, 'parental', ['none'], ['none']),
  singleReformed: of(10, 'single', ['reformed']),
  singleCatholic: of(10, 'single', ['catholic']),
  singleChristCatholic: of(10, 'single', ['christ_catholic']),
  marriedReformed: of(19, 'married', ['reformed', 'reformed']),
  marriedOneCatholic: of(19, 'married', ['catholic', 'none']),
  married2OneCatholic: of(19, 'married', ['catholic', 'none'], ['catholic', 'catholic']),
  marriedMixed: of(19, 'married', ['reformed', 'catholic']),
  single1Catholic: of(19, 'parental', ['catholic'], ['catholic']),
};

const KEY = {
  reformed: 'reformed',
  catholic: 'catholic',
  christ_catholic: 'christCatholic',
} as const;

/**
 * Difference 2, the church tax the engine gives where the calculator gives another: Catholics in the
 * city of Solothurn with wealth (21 % here for both, 12 % there on wealth), and a couple with children
 * of the one Catholic spouse (two thirds here, half there).
 */
const CHURCH_HERE: Record<string, number> = {
  'singleCatholic, income 150000, wealth 500000': 3_056, // there 3,011
  'marriedOneCatholic, income 150000, wealth 500000': 1_270, // there 1,247
  'married2OneCatholic, income 60000, wealth 0': 344, // there 258
  'married2OneCatholic, income 150000, wealth 500000': 1_693, // there 1,247
  'marriedMixed, income 150000, wealth 500000': 2_237, // there 2,215
  'single1Catholic, income 150000, wealth 500000': 2_540, // there 2,495
};

describe('the federal calculator, Solothurn 2026', () => {
  it('holds the same 104 communes and multipliers, but for the wealth of three', () => {
    expect(golden.rates).toHaveLength(104);
    expect(P.communes.value).toHaveLength(104);
    const differences: string[] = [];
    for (const r of golden.rates) {
      const c = byBfs.get(r.bfs)!;
      expect(c.name).toBe(r.name);
      expect(r.income.canton, r.name).toBe(P.cantonalRate.value);
      const ours = {
        canton: P.cantonalRate.value,
        commune: c.rateBp / 100,
        reformed: c.church.reformed / 100,
        catholic: c.church.catholic / 100,
        christCatholic: c.church.christ_catholic / 100,
      };
      expect(ours, r.name).toEqual(r.income);
      for (const k of Object.keys(ours) as (keyof Rates)[]) {
        if (r.wealth[k] !== r.income[k])
          differences.push(`${r.name}, ${k}: income ${r.income[k]}, wealth ${r.wealth[k]}`);
      }
    }
    // One Steuerfuss for income and wealth in the law (§ 253): the income's is taken.
    expect(differences.sort()).toEqual([
      'Feldbrunnen-St. Niklaus, reformed: income 16, wealth 0',
      'Obergerlafingen, commune: income 117, wealth 110',
      'Solothurn, catholic: income 21, wealth 12',
    ]);
  });

  it('holds the same personal taxes, of the canton, the commune and the parishes', () => {
    for (const c of golden.communes) {
      const o = byBfs.get(c.bfs)!;
      const own = (church?: 'reformed' | 'catholic' | 'christ_catholic') =>
        (P.personal.value + o.personal + (church ? (o.parishPersonal?.[church] ?? 0) : 0)) / 100;
      expect(
        {
          none: own(),
          reformed: own('reformed'),
          catholic: own('catholic'),
          christCatholic: own('christ_catholic'),
        },
        c.name,
      ).toEqual(c.personal);
    }
  });

  /** The engine's taxes for a case, and the case's household. */
  const ours = (c: Case) => {
    const h = HOUSEHOLDS[c.household]!;
    const x = assess({
      taxYear: 2026,
      commune: golden.capital.bfs,
      divisor: h.divisor,
      adults: h.adults.length,
      church: { adults: h.adults, children: h.children },
      incomeItems: [{ code: 'lohn', person: 'p1', amount: c.income * 100 }],
      wealthItems: [{ code: 'bargeld', person: 'p1', amount: c.wealth * 100 }],
    });
    return { h, t: x.taxes };
  };

  it('gives the calculator’s taxes in the city of Solothurn, to the franc, with its two readings put back', () => {
    expect(golden.capital).toMatchObject({ bfs: 2601 });
    expect(golden.cases).toHaveLength(182);
    const there = golden.rates.find((r) => r.bfs === 2601)!;
    const differences: string[] = [];
    let above = 0;
    for (const c of golden.cases) {
      const { h, t } = ours(c);
      const e = c.estv;
      const at = `${c.household}, income ${c.income}, wealth ${c.wealth}`;
      const near = (what: string, own: number, figure: number) => {
        if (Math.abs(own - figure * 100) >= 100)
          differences.push(`${what}, ${at}: ${(own / 100).toFixed(2)}, there ${figure}`);
      };
      // Difference 1: one franc more there from CHF 319,900, 1.9 times that for the divisor 1.9.
      const high = c.income * 10 >= P.incomeTariff.value.from * h.divisor;
      const more = high ? 10 * h.divisor : 0;
      if (high) above++;
      const income = t.simpleIncome.amount + more;
      const wealth = t.simpleWealth.amount;
      near('whole tax on income', income, e.IncomeSimpleTaxCanton);
      near('whole tax on income (commune)', income, e.IncomeSimpleTaxCity);
      near('whole tax on wealth', wealth, e.FortuneSimpleTaxCanton);
      near('whole tax on wealth (commune)', wealth, e.FortuneSimpleTaxCity);
      near('cantonal tax', t.cantonal.amount + more * 1.04, e.IncomeTaxCanton + e.FortuneTaxCanton);
      near('communal tax', t.communal.amount + more * 1.12, e.IncomeTaxCity + e.FortuneTaxCity);
      near('personal tax', t.personal.amount, e.PersonalTax);
      // Difference 2: there, each spouse's church has half, and the wealth its own multiplier.
      const share = (of: Rates) =>
        h.adults.reduce((s, a) => s + (a === 'none' ? 0 : of[KEY[a]] / 100), 0) / h.adults.length;
      near('church tax on income', income * share(there.income), e.IncomeTaxChurch);
      near('church tax on wealth', wealth * share(there.wealth), e.FortuneTaxChurch);
      near(
        'church tax',
        t.church?.amount ?? 0,
        CHURCH_HERE[at] ?? e.IncomeTaxChurch + e.FortuneTaxChurch,
      );
    }
    expect(differences).toEqual([]);
    expect(above).toBe(18);
  });

  it('ends with the calculator’s federal tax (packages/rules-ch), to the franc', () => {
    const differences: string[] = [];
    const words = { en: 'As given.', fr: 'Tel que donné.', de: 'As given.', it: 'As given.' };
    for (const c of golden.cases) {
      const h = HOUSEHOLDS[c.household]!;
      const taxable = new Trace().line(c.income * 100, words, words);
      const tax = ifdTax(ifdParamsFor(2026), taxable, h.ifd, h.children.length);
      if (Math.abs(tax.tax.amount - c.estv.IncomeTaxFed * 100) >= 100)
        differences.push(
          `${c.household}, income ${c.income}: ${(tax.tax.amount / 100).toFixed(2)}, there ${c.estv.IncomeTaxFed}`,
        );
    }
    expect(differences).toEqual([]);
  });
});
