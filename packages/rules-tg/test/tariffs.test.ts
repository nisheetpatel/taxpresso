// The income and wealth tariffs of 2026: a sample of the rows the annex to the tax law prints
// (tg-2026-tariff-einfache-steuer: the einfache Steuer at 100 percent for a single taxpayer, and for
// couples and single parents, and its percentage), with the page; scripts/tg-tariff.mjs --check
// compares every row of the annex with this module. The brackets are those of StG § 37 as the
// ordinance on the cold progression sets them (VAKP § 2).
import { describe, expect, it } from 'vitest';
import {
  bracketTenths,
  fourDecimals,
  incomeTariffTax,
  tgParamsFor,
  wealthTariffTax,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);

/** [income, single tax, single %, Vollsplitting tax, Vollsplitting %, page]. */
const ROWS: [number, number, string, number, string, number][] = [
  [12_300, 2, '0.0163', 0, '0.0000', 1],
  [14_600, 48, '0.3288', 0, '0.0000', 1],
  [16_800, 114, '0.6786', 0, '0.0000', 2],
  [18_900, 198, '1.0476', 0, '0.0000', 3],
  [21_000, 303, '1.4429', 0, '0.0000', 3],
  [24_700, 525, '2.1255', 4.05, '0.0163', 5],
  [33_300, 1_041, '3.1261', 216.65, '0.6506', 7],
  [36_800, 1_251, '3.3995', 356, '0.9674', 8],
  [60_000, 2_875, '4.7917', 1_686, '2.8100', 15],
  [61_700, 2_994, '4.8525', 1_784.9, '2.8929', 16],
  [84_400, 4_583, '5.4301', 3_258, '3.8602', 23],
  [99_900, 5_745.5, '5.7513', 4_340.35, '4.3447', 27],
  [123_400, 7_508, '6.0843', 5_988, '4.8525', 34],
  [158_400, 10_133, '6.3971', 8_437.95, '5.3270', 45],
  [315_100, 22_669, '7.1942', 20_137.4, '6.3908', 93],
  [317_000, 22_821, '7.1991', 20_282, '6.3981', 93],
];

describe('income tariff (StG § 37, VAKP § 2)', () => {
  const f = tgParamsFor(2026).income.value;
  for (const [income, single, sp, couple, cp, page] of ROWS) {
    it(`CHF ${income} (tg-2026-tariff-einfache-steuer p. ${page})`, () => {
      const s = incomeTariffTax(f, chf(income), false);
      const c = incomeTariffTax(f, chf(income), true);
      expect([s.tax, fourDecimals(s.rate), c.tax, fourDecimals(c.rate)]).toEqual([
        chf(single),
        sp,
        chf(couple),
        cp,
      ]);
    });
  }

  it('the law’s own amounts at the foot of each bracket (§ 37 Abs. 1 Ziff. 1 to 8, p. 21)', () => {
    for (const [from, tax] of [
      [12_200, 0],
      [14_600, 48],
      [16_800, 114],
      [18_900, 198],
      [21_000, 303],
      [36_800, 1_251],
      [84_400, 4_583],
      [158_400, 10_133],
    ] as const) {
      expect(bracketTenths(f, from), `${from}`).toBe(tax * 1_000);
    }
    // 8 percent above the last one.
    expect(incomeTariffTax(f, chf(258_400), false).tax).toBe(chf(10_133 + 8_000));
  });

  it('takes whole hundreds of francs, and half of them in whole hundreds again', () => {
    expect(incomeTariffTax(f, chf(62_799.95), false)).toEqual(
      incomeTariffTax(f, chf(62_700), false),
    );
    // Half of 53,300 is 26,650, taken as 26,600: 2.4023 % (p. 13).
    const c = incomeTariffTax(f, chf(53_300), true);
    expect([c.rateIncome, c.tax]).toEqual([26_600, chf(1_280.45)]);
    expect(incomeTariffTax(f, 0, true).tax).toBe(0);
    expect(incomeTariffTax(f, chf(12_200), false).tax).toBe(0);
  });
});

describe('wealth tariff (StG § 54)', () => {
  const w = tgParamsFor(2026).wealth.value;
  it('1.1 per mille, the francs under 1,000 dropped', () => {
    expect(wealthTariffTax(w, chf(1_400_000))).toEqual({
      tax: chf(1_540),
      base: chf(1_400_000),
    });
    expect(wealthTariffTax(w, chf(100_900))).toEqual({ tax: chf(110), base: chf(100_000) });
    expect(wealthTariffTax(w, chf(999)).tax).toBe(0);
    expect(wealthTariffTax(w, chf(1_000)).tax).toBe(chf(1.1));
  });
});

describe('the years', () => {
  it('fails closed for a year without official values', () => {
    expect(() => tgParamsFor(2025)).toThrow(RangeError);
    expect(() => tgParamsFor(2027)).toThrow(/not supported/);
  });
});
