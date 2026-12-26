// Thurgau against the Federal Tax Administration's own calculator (SPEC.md section 13, item 2):
// test/golden/estv/tg-2026.json holds what swisstaxcalculator.estv.admin.ch holds and computes,
// recorded by scripts/estv-cantons-golden.mjs, a dev tool. Nothing here uses the network.
//
// - `rates`: the cantonal multiplier, each commune's with its schools, and the churches'. The canton
//   publishes no table Taxpresso could fetch (docs/sources/tg/NOTES.md, Gaps), so the communes' table
//   is this one: compared to catch a slip in the script that wrote it, not as a second source. The
//   canton's own multiplier is also in the practice's worked examples only as a round 300 %.
// - `cases`: the taxes of made-up cases in Frauenfeld from a taxable income and wealth given as they
//   are: the tariff (the law's annex), Vollsplitting, the wealth tax, the multipliers and the church
//   tax. Nothing about the deductions. This is a real check: the tariff comes from the canton.
//
// The calculator answers in whole francs; the engine works to 5 centimes. A figure matches when it
// is within a franc. What differs is pinned below and explained in docs/sources/tg/NOTES.md,
// "Checked against the federal calculator".
import { readFileSync } from 'node:fs';
import { ifdParamsFor, ifdTax, Trace, type IfdScale } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { assess, tgParamsFor, type ChurchShare } from '../src/index.js';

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
  estv: Record<
    | 'IncomeSimpleTaxCanton'
    | 'IncomeTaxCanton'
    | 'IncomeTaxCity'
    | 'IncomeTaxChurch'
    | 'FortuneSimpleTaxCanton'
    | 'FortuneTaxCanton'
    | 'FortuneTaxCity'
    | 'FortuneTaxChurch'
    | 'PersonalTax'
    | 'IncomeTaxFed',
    number
  >;
}
interface Golden {
  capital: { bfs: number; name: string };
  rates: { bfs: number; name: string; income: Rates; wealth: Rates }[];
  cases: Case[];
}

const golden = JSON.parse(
  readFileSync(new URL('../../../test/golden/estv/tg-2026.json', import.meta.url), 'utf8'),
) as Golden;
const P = tgParamsFor(2026);
const byBfs = new Map(P.communes.value.map((c) => [c.bfs, c]));

type Church = 'reformed' | 'catholic';
/**
 * The household as the engine takes it: Vollsplitting for a married couple and for a parent living
 * with their child (StG § 37 Abs. 2), its church (or half of the tax for each church of a mixed
 * marriage, and half for the only member, StV § 56), and the federal scale with its reductions per
 * child (LIFD art. 36).
 */
const HOUSEHOLDS: Record<
  string,
  { splitting: boolean; church?: readonly Church[]; half?: true; ifd: IfdScale; children: number }
> = {
  single: { splitting: false, ifd: 'single', children: 0 },
  married: { splitting: true, ifd: 'married', children: 0 },
  married2: { splitting: true, ifd: 'married', children: 2 },
  single1: { splitting: true, ifd: 'parental', children: 1 },
  singleReformed: { splitting: false, church: ['reformed'], ifd: 'single', children: 0 },
  singleCatholic: { splitting: false, church: ['catholic'], ifd: 'single', children: 0 },
  // The Christ Catholic church levies none in Thurgau: neither here nor there.
  singleChristCatholic: { splitting: false, ifd: 'single', children: 0 },
  marriedReformed: { splitting: true, church: ['reformed'], ifd: 'married', children: 0 },
  married2Reformed: { splitting: true, church: ['reformed'], ifd: 'married', children: 2 },
  marriedMixed: {
    splitting: true,
    church: ['reformed', 'catholic'],
    half: true,
    ifd: 'married',
    children: 0,
  },
  marriedOneReformed: {
    splitting: true,
    church: ['reformed'],
    half: true,
    ifd: 'married',
    children: 0,
  },
};

const frauenfeld = byBfs.get(4566)!;
const shares = (h: { church?: readonly Church[]; half?: true }): ChurchShare[] =>
  (h.church ?? []).map((confession, i) => ({
    person: h.half ? (i ? 'p2' : 'p1') : 'household',
    confession,
    rate: frauenfeld[confession],
    share: h.half ? 50 : 100,
  }));

describe('the federal calculator, Thurgau 2026', () => {
  it('has the engine’s 80 communes and multipliers, one for income and wealth', () => {
    expect(golden.rates).toHaveLength(80);
    expect(P.communes.value).toHaveLength(80);
    for (const r of golden.rates) {
      const c = byBfs.get(r.bfs);
      expect(c?.name, `BFS ${r.bfs}`).toBe(r.name);
      expect(r.wealth, r.name).toEqual(r.income);
      expect(r.income.canton * 100, r.name).toBe(P.multiplier.value);
      expect([c!.rate, c!.reformed, c!.catholic], r.name).toEqual(
        [r.income.commune, r.income.reformed, r.income.catholic].map((x) => Math.round(x * 100)),
      );
      expect(r.income.christCatholic, r.name).toBe(0);
    }
  });

  it('gives the engine’s taxes in Frauenfeld, to the franc, but for one explained case', () => {
    expect(golden.capital).toEqual({ bfs: 4566, name: 'Frauenfeld' });
    expect(golden.cases).toHaveLength(180);
    const differences: string[] = [];
    for (const c of golden.cases) {
      const h = HOUSEHOLDS[c.household]!;
      const e = c.estv;
      const at = `${c.household}, income ${c.income}, wealth ${c.wealth}`;
      const near = (what: string, ours: number, figure: number) => {
        if (Math.abs(ours - figure * 100) >= 100) {
          differences.push(
            `${what}, ${at}: engine ${(ours / 100).toFixed(2)}, calculator ${figure}`,
          );
        }
      };
      const run = (income: number, wealth: number) =>
        assess({
          taxYear: 2026,
          communeBfs: golden.capital.bfs,
          splitting: h.splitting,
          church: shares(h),
          incomeItems: [{ code: 'lohn-p1', person: 'p1', amount: income * 100 }],
          wealthItems: [{ code: 'v-wertschriften', person: 'household', amount: wealth * 100 }],
        }).taxes;
      const x = run(c.income, c.wealth);
      near('simple tax on income', x.simpleIncome.amount, e.IncomeSimpleTaxCanton);
      near('cantonal tax on income', x.cantonalIncome.amount, e.IncomeTaxCanton);
      near('communal tax on income', x.communalIncome.amount, e.IncomeTaxCity);
      near('simple tax on wealth', x.simpleWealth.amount, e.FortuneSimpleTaxCanton);
      near('cantonal tax on wealth', x.cantonalWealth.amount, e.FortuneTaxCanton);
      near('communal tax on wealth', x.communalWealth.amount, e.FortuneTaxCity);
      // One line here for both, two there.
      near('church, income', run(c.income, 0).church?.amount ?? 0, e.IncomeTaxChurch);
      near('church, wealth', run(0, c.wealth).church?.amount ?? 0, e.FortuneTaxChurch);
      if (e.PersonalTax !== 0) differences.push(`${at}: a personal tax there`);
    }
    expect(differences).toEqual(EXPLAINED);
  });

  it('collects nothing on a simple tax under CHF 30, as StV § 48 says', () => {
    const at = (income: number) =>
      golden.cases.find((c) => c.household === 'single' && c.income === income && !c.wealth)!.estv;
    expect(at(13_333).IncomeSimpleTaxCanton).toBe(22);
    expect(at(13_333).IncomeTaxCanton).toBe(0);
  });

  it('leaves out the tax credit for minor children, which the law gives (StG § 188a)', () => {
    // Difference 2: a couple with two children pays the calculator the same as one without.
    const tax = (household: string, income: number) => {
      const c = golden.cases.find(
        (x) => x.household === household && x.income === income && x.wealth === 0,
      )!;
      return c.estv.IncomeTaxCanton + c.estv.IncomeTaxCity;
    };
    expect(tax('married2', 100_000)).toBe(tax('married', 100_000));
  });

  it('ends with the calculator’s federal tax (packages/rules-ch), to the franc', () => {
    const differences: string[] = [];
    const words = { en: 'As given.', fr: 'Tel que donné.', de: 'As given.', it: 'As given.' };
    for (const c of golden.cases) {
      const h = HOUSEHOLDS[c.household]!;
      const taxable = new Trace().line(c.income * 100, words, words);
      const tax = ifdTax(ifdParamsFor(2026), taxable, h.ifd, h.children).tax.amount;
      if (Math.abs(tax - c.estv.IncomeTaxFed * 100) >= 100) {
        differences.push(
          `${c.household}, income ${c.income}: engine ${(tax / 100).toFixed(2)}, calculator ${c.estv.IncomeTaxFed}`,
        );
      }
    }
    expect(differences).toEqual([]);
  });
});

/**
 * Difference 1: at 5,000,000 with Vollsplitting, the engine takes the rate at 2,500,000 with the four
 * decimals of the law's annex (7.8984 %; tg-2026-tariff-einfache-steuer p. 94 works its example out
 * that way), the calculator more of them: CHF 2 on 394,920. The canton's document is followed.
 */
const EXPLAINED = ['married', 'married2', 'single1'].flatMap((household) => {
  const at = `${household}, income 5000000, wealth 0`;
  return [
    `simple tax on income, ${at}: engine 394920.00, calculator 394922`,
    `cantonal tax on income, ${at}: engine 430462.80, calculator 430465`,
    `communal tax on income, ${at}: engine 560786.40, calculator 560789`,
  ];
});
