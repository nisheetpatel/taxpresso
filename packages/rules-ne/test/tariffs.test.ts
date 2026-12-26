// The scales against the canton's printed tables: rows read in ne-2025-tariff-revenu-pp (every
// CHF 100 of income from 7,800 to 1,000,000, "applicable dès le 1er janvier 2024", the scale of
// 2024 to 2026) and ne-2025-tariff-fortune-pp (every CHF 1,000 of wealth from 51,000), with their
// page. All 9,923 rows of income and 950 of wealth, both columns, are compared by
// scripts/ne-tariff.mjs --check (the PDFs stay on the developer's computer).
import { describe, expect, it } from 'vitest';
import { baseTax, neParamsFor, rateAmount, rateOf, rounded } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const P = neParamsFor(2026);

// [taxable income CHF, tax of a single person, its rate %, tax of a family, its rate %, page]
const INCOME: [number, number, number, number, number, number][] = [
  [7_800, 2.0, 0.0254, 0, 0, 1],
  [10_300, 51.5, 0.4998, 0, 0, 1],
  [10_400, 54.95, 0.5285, 0, 0, 1],
  [15_000, 237.1, 1.5808, 3.8, 0.0254, 2],
  [15_100, 241.1, 1.5966, 3.85, 0.0254, 2],
  [15_500, 256.9, 1.6575, 11.5, 0.0743, 2],
  [20_600, 660.9, 3.2083, 128.7, 0.6247, 3],
  [30_900, 1_843.85, 5.9672, 572.8, 1.8538, 5],
  [35_000, 2_327.0, 6.6486, 905.45, 2.587, 6],
  [41_800, 3_131.05, 7.4906, 1_516.6, 3.6282, 7],
  [41_900, 3_143.25, 7.5018, 1_520.2, 3.6282, 7],
  [60_000, 5_389.1, 8.9819, 3_614.1, 6.0235, 10],
  [72_100, 6_973.2, 9.6716, 5_031.1, 6.978, 12],
  [100_000, 10_875.9, 10.8759, 8_414.15, 8.4142, 17],
  [154_500, 19_097.75, 12.361, 15_571.75, 10.0788, 26],
  [206_000, 27_264.9, 13.2354, 22_903.75, 11.1183, 35],
  [300_000, 39_828.1, 13.276, 37_173.35, 12.3911, 51],
  [309_000, 41_030.95, 13.2786, 38_567.5, 12.4814, 53],
  [362_700, 48_340.9, 13.3281, 47_066.8, 12.9768, 62],
  [362_800, 48_354.55, 13.3281, 47_079.8, 12.9768, 62],
  [362_900, 48_368.15, 13.3282, 47_098.65, 12.9784, 62],
  [412_000, 55_051.9, 13.3621, 54_550.45, 13.2404, 71],
  [412_100, 55_065.85, 13.3623, 54_563.7, 13.2404, 71],
  [500_000, 67_248.8, 13.4498, 66_311.75, 13.2623, 86],
  [800_000, 108_828.8, 13.6036, 106_935.4, 13.3669, 138],
  [1_000_000, 136_548.8, 13.6549, 134_655.4, 13.4655, 172],
];

// [taxable wealth CHF, tax of a single person, its rate ‰, tax of a family, its rate ‰, page]
const WEALTH: [number, number, number, number, number, number][] = [
  [51_000, 3, 0.0588, 0, 0, 1],
  [60_000, 30, 0.5, 0, 0, 1],
  [97_000, 141, 1.4536, 0.0, 0.0, 2],
  [98_000, 144, 1.4694, 0, 0, 2],
  [200_000, 450, 2.25, 311.55, 1.5577, 4],
  [220_000, 530, 2.4091, 370.55, 1.6842, 5],
  [350_000, 1_050, 3.0, 761.55, 2.1758, 8],
  [384_000, 1_220, 3.1771, 862.55, 2.2462, 9],
  [385_000, 1_225, 3.1818, 866.25, 2.25, 9],
  [500_000, 1_800, 3.6, 1_326.9, 2.6538, 12],
  [501_000, 1_803.6, 3.6, 1_329.6, 2.6538, 12],
  [673_000, 2_422.8, 3.6, 2_017.05, 2.9971, 16],
  [674_000, 2_426.4, 3.6, 2_022.0, 3.0, 16],
  [962_000, 3_463.2, 3.6, 3_463.2, 3.6, 23],
  [1_000_000, 3_600, 3.6, 3_600, 3.6, 24],
];

describe('income scale (LCdir art. 40bquater, printed table)', () => {
  const scale = P.incomeScale.value;
  it('taxes and rates of the table’s rows, both columns', () => {
    for (const [income, ts, rs, tf, rf, page] of INCOME) {
      const at = `CHF ${income} (p. ${page})`;
      expect(baseTax(scale, chf(income), false), at).toBe(chf(ts));
      expect(baseTax(scale, chf(income), true), at).toBe(chf(tf));
      expect(rounded(rateOf(scale, chf(income), false)), at).toBe(Math.round(rs * 10_000));
      expect(rounded(rateOf(scale, chf(income), true)), at).toBe(Math.round(rf * 10_000));
    }
  });

  it('nothing up to CHF 7,700; fractions under CHF 100 dropped (al. 4)', () => {
    expect(baseTax(scale, chf(7_700), false)).toBe(0);
    expect(baseTax(scale, chf(7_799.95), false)).toBe(0);
    expect(baseTax(scale, chf(60_099.95), false)).toBe(chf(5_389.1));
    expect(baseTax(scale, 0, true)).toBe(0);
    expect(rounded(rateOf(scale, 0, false))).toBe(0);
  });

  it('a family pays the rate of 52 % of its income, in whole CHF 100 (al. 3)', () => {
    expect(rateAmount(scale, chf(60_000), true)).toBe(chf(31_200));
    expect(rateAmount(scale, chf(60_100), true)).toBe(chf(31_200));
    expect(rateAmount(scale, chf(60_000), false)).toBe(chf(60_000));
  });

  it('above the table, 13.86 % of the part above CHF 412,000 (LCdir p. 29)', () => {
    expect(baseTax(scale, chf(2_000_000), false)).toBe(chf(55_052 + 0.1386 * 1_588_000));
  });
});

describe('wealth scale (LCdir art. 53, printed table)', () => {
  const scale = P.wealthScale.value;
  it('taxes and rates of the table’s rows, both columns', () => {
    for (const [wealth, ts, rs, tf, rf, page] of WEALTH) {
      const at = `CHF ${wealth} (p. ${page})`;
      expect(baseTax(scale, chf(wealth), false), at).toBe(chf(ts));
      expect(baseTax(scale, chf(wealth), true), at).toBe(chf(tf));
      // Per mille in ten-thousandths: ten times the hundredth part a percent has.
      expect(rounded(rateOf(scale, chf(wealth), false)), at).toBeCloseTo(rs * 1_000, 0);
      expect(rounded(rateOf(scale, chf(wealth), true)), at).toBeCloseTo(rf * 1_000, 0);
    }
  });

  it('in whole CHF 1,000; 3.6 ‰ of the whole above CHF 500,000 (al. 1 and 4)', () => {
    expect(baseTax(scale, chf(220_999), false)).toBe(chf(530));
    expect(baseTax(scale, chf(50_999), false)).toBe(0);
    expect(baseTax(scale, chf(3_000_000), false)).toBe(chf(10_800));
    expect(baseTax(scale, chf(3_000_000), true)).toBe(chf(10_800));
  });
});

describe('the cantonal coefficient', () => {
  it('124 % for 2025 and 2026 (decree of 2 December 2025)', () => {
    expect(P.coefficient.value).toBe(12_400);
  });
  it('any other year fails closed', () => {
    expect(() => neParamsFor(2025)).toThrow(RangeError);
    expect(() => neParamsFor(2027)).toThrow(RangeError);
  });
});
