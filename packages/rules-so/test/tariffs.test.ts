// Solothurn's tariffs, as the law writes them (StG § 44 Abs. 1 as adjusted for 2026 by the
// Steuerverordnung Nr. 20 § 1bis; § 72 Abs. 1): the steps, the rate on the whole amount above them,
// the divisor 1.9 of § 44 Abs. 2 and the rate to seven decimals (VVStG § 4 Abs. 1).
import { describe, expect, it } from 'vitest';
import {
  incomeRate,
  incomeSimpleTax,
  soParamsFor,
  stepsTotal,
  tariffFraction,
  wealthSimpleTax,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const P = soParamsFor(2026);
const income = P.incomeTariff.value;
const wealth = P.wealthTariff.value;

describe('the income tariff of 2026', () => {
  it('has the steps of § 1bis, which end where the rate on the whole income starts', () => {
    expect(income.steps[0]).toEqual([12_400, 0]);
    expect(stepsTotal(income)).toBe(319_900);
    expect(income.from).toBe(319_900);
  });

  // Added up by hand from the law's steps: 12,400 free, then 4.5, 5, 6.5, 8, 9, 9.5, 10, 10.5 and
  // 11.5 %.
  it.each([
    [12_400, 0],
    [16_500, 184.5], // 4,100 x 4.5 %
    [20_600, 389.5], // + 4,100 x 5 %
    [23_700, 591], // + 3,100 x 6.5 %
    [25_800, 759], // + 2,100 x 8 %
    [28_900, 1_038], // + 3,100 x 9 %
    [40_200, 2_111.5], // + 11,300 x 9.5 %
    [55_700, 3_661.5], // + 15,500 x 10 %
    [101_100, 8_428.5], // + 45,400 x 10.5 %
  ])('CHF %i: CHF %d', (amount, tax) => {
    expect(tariffFraction(income, chf(amount)) / income.denominator).toBeCloseTo(chf(tax), 5);
    // The rate of seven decimals moves the tax by less than 5 centimes.
    expect(Math.abs(incomeSimpleTax(income, chf(amount), 10) - chf(tax))).toBeLessThan(5);
  });

  it('is 10.5 % of the whole income from CHF 319,900', () => {
    expect(incomeSimpleTax(income, chf(319_900), 10)).toBe(chf(33_589.5));
    expect(incomeSimpleTax(income, chf(400_000), 10)).toBe(chf(42_000));
    // Just below, the steps: 8,428.50 and 218,700 x 11.5 %.
    expect(incomeSimpleTax(income, chf(319_800), 10)).toBe(chf(33_579));
  });

  it('takes the rate of the income divided by 1.9 for couples and parents (§ 44 Abs. 2)', () => {
    // 60,000 / 1.9 = 31,578.95: its tax 1,292.50 is 4.0929167 % of it, applied to 60,000.
    const rate = incomeRate(income, chf(60_000), 19) / 1e7;
    expect(rate).toBeCloseTo(
      (tariffFraction(income, 6_000_000 / 1.9) / 1e4 / (6_000_000 / 1.9)) * 100,
      6,
    );
    expect(incomeSimpleTax(income, chf(60_000), 19)).toBe(245_575);
    expect(incomeSimpleTax(income, chf(23_560), 19)).toBe(0); // 12,400 x 1.9
    // Above 319,900 x 1.9 = 607,810, 10.5 % of the whole.
    expect(incomeSimpleTax(income, chf(607_810), 19)).toBe(chf(63_820.05));
  });

  it('never falls when the income rises', () => {
    for (const divisor of [10, 19] as const) {
      let last = 0;
      for (let francs = 0; francs <= 700_000; francs += 250) {
        const tax = incomeSimpleTax(income, chf(francs), divisor);
        expect(tax, `${francs}`).toBeGreaterThanOrEqual(last);
        last = tax;
      }
    }
  });
});

describe('the wealth tariff', () => {
  it.each([
    [50_000, 37.5], // 0.75 per mille
    [100_000, 87.5], // + 50,000 x 1
    [150_000, 150], // + 50,000 x 1.25
    [1_000_000, 1_000], // + 850,000 x 1
    [2_000_000, 2_400], // + 1,000,000 x 1.4
    [3_000_000, 3_900], // 1.3 per mille of the whole
    [5_000_000, 6_500],
  ])('CHF %i: CHF %d', (amount, tax) => {
    expect(wealthSimpleTax(wealth, chf(amount))).toBe(chf(tax));
  });

  it('joins the steps and the rate on the whole wealth at 3 million', () => {
    expect(stepsTotal(wealth)).toBe(wealth.from);
    expect(tariffFraction(wealth, chf(2_999_999.99)) / wealth.denominator).toBeCloseTo(
      chf(3_900),
      0,
    );
  });
});
