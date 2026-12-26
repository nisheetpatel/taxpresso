// Valais against the Federal Tax Administration's own calculator (SPEC.md section 13, item 2):
// test/golden/estv/vs-2026.json holds what swisstaxcalculator.estv.admin.ch holds and computes,
// recorded by scripts/estv-cantons-golden.mjs, a dev tool. Nothing here uses the network.
//
// - `rates`: the coefficient of each of the 122 communes, in percent.
// - `communes`: the communal tax of each commune on five incomes, which shows its own indexation of
//   the communes' scale (LF art. 178 al. 5 and 6): two communes with the same coefficient tax the
//   same income differently.
// - `cases`: the taxes of made-up cases in Sion from a taxable income and wealth given as they are:
//   the two income scales, the tax cut, CHF 300 per child, the CHF 10 at least, the wealth scale and
//   the personal tax. Nothing about the deductions.
//
// The calculator is evidence, not the authority. It works the scales out differently from the
// canton: it divides the income once by the whole index and drops the francs then, and answers in
// whole francs, where the canton's own table (annex 1 of the law, vs-2026-law-loi-fiscale p. 204)
// comes from an income brought back to the law's scale in steps (src/tariff.ts). The two are within a
// franc or so of each other; both ways are checked here (docs/sources/vs/NOTES.md, "Against the
// federal calculator").
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  assess,
  communeByBfs,
  communesFor,
  NOTE,
  vsParamsFor,
  VsUnsupported,
  type IndexedScale,
  type TaxFamily,
} from '../src/index.js';

interface Estv {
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
}
interface Rates {
  canton: number;
  commune: number;
  reformed: number;
  catholic: number;
  christCatholic: number;
}
interface Golden {
  capital: { bfs: number; name: string };
  rates: { bfs: number; name: string; income: Rates; wealth: Rates }[];
  cases: { household: string; income: number; wealth: number; estv: Estv }[];
  communes: {
    bfs: number;
    name: string;
    incomes: { income: number; simple: number; tax: number }[];
    wealthOfOneMillion: number;
    personal: number;
  }[];
}

const golden = JSON.parse(
  readFileSync(new URL('../../../test/golden/estv/vs-2026.json', import.meta.url), 'utf8'),
) as Golden;
const P = vsParamsFor(2026);

const NONE: TaxFamily = { cut: 'none', childUnits: 0 };
/** The household as the engine takes it (LF art. 31a, 32 al. 3 let. a). */
const HOUSEHOLDS: Record<string, TaxFamily> = {
  single: NONE,
  married: { cut: 'full', childUnits: 0 },
  married2: { cut: 'full', childUnits: 2 },
  single1: { cut: 'full', childUnits: 1 },
  singleReformed: NONE,
  singleCatholic: NONE,
  singleChristCatholic: NONE,
  marriedReformed: { cut: 'full', childUnits: 0 },
  marriedCatholic: { cut: 'full', childUnits: 0 },
  married2Catholic: { cut: 'full', childUnits: 2 },
  single1Catholic: { cut: 'full', childUnits: 1 },
  marriedOneCatholic: { cut: 'full', childUnits: 0 },
};
/** Who pays the church tax of a commune that levies one (LREE art. 13 al. 3, art. 14 al. 3). */
const CHURCH: Record<string, 'full' | 'half'> = {
  singleCatholic: 'full',
  marriedCatholic: 'full',
  married2Catholic: 'full',
  single1Catholic: 'full',
  marriedOneCatholic: 'half',
};

/** The taxes on an income and a wealth in whole francs, given as taxable. */
const taxes = (
  commune: number,
  family: TaxFamily,
  income: number,
  wealth: number,
  church?: 'full' | 'half',
) =>
  assess({
    taxYear: 2026,
    commune,
    family,
    ...(church ? { church } : {}),
    incomeItems: [{ code: '310', person: 'p1', amount: income * 100 }],
    wealthItems: [{ code: '3200', person: 'household', amount: wealth * 100 }],
    wealthYield: 0,
  }).taxes;

/**
 * The calculator's own way to the tax of a scale, in francs, not rounded: the income divided once by
 * the whole index and the decimals dropped, then the law's straight line between two classes.
 */
function theirWay({ classes, index }: IndexedScale, income: number): number {
  const chf = Math.floor(income / 100) * 100;
  const factor = 1.1 ** Math.floor((index - 100) / 10) * (1 + ((index - 100) % 10) / 100);
  const x = Math.floor(chf / factor + 1e-9);
  const at = classes.findIndex(([top]) => x <= top);
  const rate = () => {
    if (at === 0) return classes[0]![1];
    if (at < 0) return classes.at(-1)![1];
    const [a, ra] = classes[at - 1]!;
    const [b, rb] = classes[at]!;
    return ra + ((rb - ra) * (x - a)) / (b - a);
  };
  return (chf * rate()) / 1_000_000;
}

const cantonScale = P.income.canton.value;
const communeScale = (index: number): IndexedScale => ({ ...P.income.communes.value, index });

describe('the federal calculator, Valais 2026', () => {
  it('has the coefficient of every commune, the same on income and on wealth', () => {
    expect(golden.rates.length).toBe(122);
    expect(communesFor(2026).value.length).toBe(122);
    for (const r of golden.rates) {
      expect(r.wealth, r.name).toEqual(r.income);
      expect([r.income.canton, r.income.reformed, r.income.christCatholic], r.name).toEqual([
        100, 0, 0,
      ]);
      expect(communeByBfs(2026, r.bfs), r.name).toMatchObject({
        name: r.name,
        coefficient: r.income.commune,
      });
    }
  });

  // The church tax (impôt de culte, LREE art. 14): in percent of the communal tax, for the Roman
  // Catholic church only. The federal information on church taxes of January 2022 counts three
  // communes, with 3 % for both churches in Sion (docs/sources/vs/NOTES.md).
  it('has a church tax in five communes', () => {
    const theirs = golden.rates.filter((r) => r.income.catholic > 0);
    expect(theirs.map((r) => `${r.name} ${r.income.catholic}`)).toEqual([
      'Saxon 2.5',
      'Vouvry 4',
      'Savièse 2.5',
      'Sion 3',
      'Törbel 5',
    ]);
    for (const c of communesFor(2026).value) {
      const r = golden.rates.find((x) => x.bfs === c.bfs)!;
      expect(c.catholic ?? 0, c.name).toBe(r.income.catholic * 100);
    }
  });

  it('gives the calculator’s scale of every commune, its own way to the franc', () => {
    expect(golden.communes.length).toBe(122);
    const apart: number[] = [];
    for (const c of golden.communes) {
      const own = communeByBfs(2026, c.bfs)!;
      expect(c.incomes.length, c.name).toBe(5);
      for (const { income, simple } of c.incomes) {
        const at = `${c.name}, income ${income}`;
        expect(Math.round(theirWay(communeScale(own.index), income)), at).toBe(simple);
        // The engine's: the canton's way (src/tariff.ts), before the commune's coefficient.
        const x = taxes(c.bfs, NONE, income, 0);
        apart.push(Math.abs(x.communalBase.amount / own.coefficient - simple));
      }
      // The wealth tax, the same scale in every commune, times its coefficient; the personal tax.
      const w = taxes(c.bfs, NONE, 1_000_000, 1_000_000);
      expect(w.communalWealth.amount, c.name).toBe(c.wealthOfOneMillion * 100);
      expect(w.personal.amount, c.name).toBe(c.personal * 100);
    }
    expect(apart.length).toBe(610);
    // Their francs are rounded, so half a franc and what the dropped decimals change.
    expect(Math.max(...apart)).toBeLessThan(1.5);
  });

  it('two communes with the same coefficient tax the same income differently', () => {
    const same = communesFor(2026).value.filter((c) => c.coefficient === 110);
    expect(new Set(same.map((c) => c.index)).size).toBeGreaterThan(3);
  });

  const sion = golden.capital.bfs;
  const C = communeByBfs(2026, sion)!;

  it('gives the calculator’s taxes in Sion', () => {
    expect(golden.cases.length).toBe(182);
    expect(golden.capital.name).toBe('Sion');
    const differences: string[] = [];
    const near = (what: string, ours: number, theirs: number, within: number) => {
      if (Math.abs(ours / 100 - theirs) > within)
        differences.push(`${what}: engine ${(ours / 100).toFixed(2)}, calculator ${theirs}`);
    };
    for (const c of golden.cases) {
      const family = HOUSEHOLDS[c.household]!;
      const at = `${c.household}, income ${c.income}, wealth ${c.wealth}`;
      const e = c.estv;
      // Their own way gives their base taxes to the franc.
      if (c.income > 0) {
        expect(Math.round(theirWay(cantonScale, c.income)), at).toBe(e.IncomeSimpleTaxCanton);
        const city = theirWay(communeScale(C.index), c.income);
        expect(Math.round(city), at).toBe(e.IncomeSimpleTaxCity);
      }
      const church = CHURCH[c.household];
      const x = taxes(sion, family, c.income, 0, church);
      near(`canton, base, ${at}`, x.cantonalBase.amount, e.IncomeSimpleTaxCanton, 1.5);
      near(`canton, income, ${at}`, x.cantonalIncome.amount, e.IncomeTaxCanton, 1.5);
      near(`commune, income, ${at}`, x.communalIncome.amount, e.IncomeTaxCity, 1.5);
      // Wealth, next to an income high enough for the limit on the wealth tax to stay out of the way.
      const w = taxes(sion, family, 5_000_000, c.wealth, church);
      expect(w.cantonalWealth.amount, at).toBe(e.FortuneTaxCanton * 100);
      near(`commune, wealth, ${at}`, w.communalWealth.amount, e.FortuneTaxCity, 0.5);
      near(`church, income, ${at}`, x.churchIncome?.amount ?? 0, e.IncomeTaxChurch, 0.6);
      near(`church, wealth, ${at}`, w.churchWealth?.amount ?? 0, e.FortuneTaxChurch, 0.6);
      expect(e.PersonalTax, at).toBe(24);
    }
    expect(differences).toEqual([]);
  });

  // The personal tax is not due without income and wealth (LF art. 177): the calculator has it.
  it('levies no personal tax without income and wealth, where the calculator has CHF 24', () => {
    for (const c of golden.cases) {
      const x = taxes(sion, HOUSEHOLDS[c.household]!, c.income, 0);
      expect(x.personal.amount).toBe(c.income > 0 ? 2_400 : 0);
    }
  });

  // The limit on the wealth tax (RS 642.300 art. 2): the tax office works it out, the calculator
  // does not know it; the engine gives no tax where it could apply.
  it('computes no tax where the limit on the wealth tax could apply', () => {
    const refused: string[] = [];
    for (const c of golden.cases) {
      try {
        taxes(sion, HOUSEHOLDS[c.household]!, c.income, c.wealth);
      } catch (err) {
        if (!(err instanceof VsUnsupported) || err.note !== NOTE.wealthLimit) throw err;
        refused.push(`${c.household}, income ${c.income}, wealth ${c.wealth}`);
      }
    }
    expect(refused).toEqual(
      ['single', 'married'].flatMap((h) =>
        [2_000_000, 3_000_000, 5_000_000, 10_000_000].map((w) => `${h}, income 60000, wealth ${w}`),
      ),
    );
  });
});
