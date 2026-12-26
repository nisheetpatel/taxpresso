// The official examples (ne-2025-guide-instructions-generales-pp p. 52 and 53, the calculation of
// the tax in the city of Neuchâtel; ne-2026-guide-depart-deces-pp p. 5, the tables of the deduction
// for a modest income and of the deduction for children), against the engine's rules. The amounts are
// the canton's; the households are invented ones of the guide.
import { describe, expect, it } from 'vitest';
import { assess, baseTax, neParamsFor, tapered } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const P = neParamsFor(2026);

const taxes = (income: number, wealth: number, family: boolean) =>
  assess({
    taxYear: 2026,
    commune: 'Neuchâtel',
    family,
    incomeItems: [{ code: '1.11', person: 'p1', amount: chf(income) }],
    wealthItems: [{ code: '3.1', person: 'p1', amount: chf(wealth) }],
  }).taxes;

describe('guide p. 52: the tax on income in the city of Neuchâtel', () => {
  it('a single person with a taxable income of 35,000', () => {
    // 30,900: 1,844; the next 4,100 at 11.781 %: 483. Base tax 2,327. Canton 124 %: 2,885.48,
    // 2,885.50; city 65 %: 1,512.55.
    const x = taxes(35_000, 0, false);
    expect(x.incomeBase.amount).toBe(chf(2_327));
    expect(x.cantonalIncome.amount).toBe(chf(2_885.5));
    expect(x.communalIncome.amount).toBe(chf(1_512.55));
    expect(x.total.amount).toBe(chf(4_398.05));
  });

  it('a couple with a taxable income of 60,000, at the rate of 52 %', () => {
    // The guide rounds a figure on the way: base tax 3,614.15, 4,481.55 and 2,349.20, together
    // 6,830.75. The canton's own table prints 3,614.10 for 60,000 (ne-2025-tariff-revenu-pp p. 10),
    // which the engine follows on all its rows: 5 centimes less for the base and for the city.
    expect(baseTax(P.incomeScale.value, chf(60_000), true)).toBe(chf(3_614.1));
    const x = taxes(60_000, 0, true);
    expect(x.cantonalIncome.amount).toBe(chf(4_481.5));
    expect(x.communalIncome.amount).toBe(chf(2_349.15));
    expect(Math.abs(x.total.amount - chf(6_830.75))).toBeLessThanOrEqual(10);
  });
});

describe('guide p. 53: the tax on wealth in the city of Neuchâtel', () => {
  it('a single person with a taxable wealth of 220,000', () => {
    const x = taxes(0, 220_000, false);
    expect(x.wealthBase.amount).toBe(chf(530));
    expect(x.cantonalWealth.amount).toBe(chf(657.2));
    expect(x.communalWealth.amount).toBe(chf(344.5));
    expect(x.total.amount).toBe(chf(1_001.7));
  });

  it('a couple with a taxable wealth of 500,000, at the rate of 52 %', () => {
    const x = taxes(0, 500_000, true);
    expect(x.wealthBase.amount).toBe(chf(1_326.9));
    expect(x.cantonalWealth.amount).toBe(chf(1_645.35));
    expect(x.communalWealth.amount).toBe(chf(862.5));
    expect(x.total.amount).toBe(chf(2_507.85));
  });
});

describe('the 2026 table of the deduction for a modest income (guide for departures p. 4 to 6)', () => {
  const m = P.amounts.modest.value;
  it('families: 3,800 up to 48,000, 200 less for each whole 1,000 above', () => {
    expect(tapered(m.family, chf(48_000))).toBe(chf(3_800));
    expect(tapered(m.family, chf(48_999))).toBe(chf(3_800));
    expect(tapered(m.family, chf(49_000))).toBe(chf(3_600));
    expect(tapered(m.family, chf(66_000))).toBe(chf(200));
    expect(tapered(m.family, chf(67_000))).toBe(0);
  });
  it('others: 2,100 up to 26,000, 100 less for each whole 1,000 above; the example at 42,300', () => {
    expect(tapered(m.single, chf(26_000))).toBe(chf(2_100));
    expect(tapered(m.single, chf(42_300))).toBe(chf(500));
    expect(tapered(m.single, chf(47_000))).toBe(0);
  });
});

describe('the 2026 deduction for children (guide for departures p. 4 and 5)', () => {
  it('6,200 up to 3 years, 6,700 from 4 to 13, 8,200 from 14', () => {
    expect(P.amounts.children.value).toEqual({
      under4: chf(6_200),
      under14: chf(6_700),
      from14: chf(8_200),
    });
  });
});
