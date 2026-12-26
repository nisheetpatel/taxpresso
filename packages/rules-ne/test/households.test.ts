// Synthetic households (no real data), each derived by hand from the cited constants, line by line,
// in the comment above it. Amounts in CHF; the engine works in centimes. The base taxes are the ones
// the canton's detailed table prints (test/tariffs.test.ts). Communal coefficients of 2026:
// ne-na-tariff-coefficients-baremes-page.
import { describe, expect, it } from 'vitest';
import { allLines, computeReturn, NOTE, type NeEngineInput } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Result = ReturnType<typeof computeReturn>;
const find = (r: Result, code: string, person?: string) =>
  r.icc?.items
    .filter((i) => i.code === code && (!person || i.person === person))
    .reduce((s, i) => s + i.amount, 0);
const federal = (r: Result, code: string) =>
  r.ifd?.items.filter((i) => i.code === code).reduce((s, i) => s + i.amount, 0);

describe('H1: single, city of Neuchâtel, employed, public transport', () => {
  // 1.11: 80,000 - 5,120 (box 9) - 4,880 (box 10.1) = 70,000. 3.1: 200. Total 70,200.
  // 6.4: the public transport paid 1,000; 200 days x 15 = 3,000 (under 3,200); 3 % of 70,000 =
  // 2,100 (between 2,000 and 4,000). 6.1: 7,258. 6.8: premiums 5,000, at most 2,500.
  // Net income (6.16): 70,200 - 6,100 - 7,258 - 2,500 = 54,342. 6.18: 500 (under 5 %).
  // 6.19: 53,842; 7.1: above 46,999, nothing. Taxable 53,800.
  // Base tax: 4,312 + 2,300 x 12.672 % = 4,603.456, 4,603.45. Canton 124 %: 5,708.28, 5,708.30.
  // City 65 %: 2,992.24, 2,992.25. Wealth 40,000: under 50,000, nothing. Total 8,700.55.
  const input: NeEngineInput = {
    taxYear: 2026,
    commune: 'Neuchâtel',
    civilStatus: 'single',
    people: [
      {
        id: 'p1',
        employments: [
          { gross: amt(80_000), socialContributions: amt(5_120), pensionFund: amt(4_880) },
        ],
        commuteMode: { by: 'public_transport' },
        commuteCost: amt(1_000),
        mealDays: 200,
        pillar3a: amt(7_258),
      },
    ],
    household: { healthPremiums: amt(5_000), donations: amt(500) },
    movable: [{ owner: 'p1', value: amt(40_000), income: amt(200) }],
  };
  const r = computeReturn(input);

  it('lines of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(find(r, '1.11')).toBe(chf(70_000));
    expect(find(r, '3.1')).toBe(chf(200));
    expect(find(r, '6.4-trajet')).toBe(chf(-1_000));
    expect(find(r, '6.4-repas')).toBe(chf(-3_000));
    expect(find(r, '6.4-autres')).toBe(chf(-2_100));
    expect(find(r, '6.1-3a')).toBe(chf(-7_258));
    expect(find(r, '6.8')).toBe(chf(-2_500));
    expect(find(r, '6.18')).toBe(chf(-500));
    expect(find(r, '7.1')).toBe(0);
    expect(r.icc?.grossIncome.amount).toBe(chf(70_200));
    expect(r.icc?.netIncome.amount).toBe(chf(54_342));
    expect(r.icc?.incomeAfterCosts.amount).toBe(chf(53_842));
    expect(r.icc?.taxableIncome.amount).toBe(chf(53_800));
    expect(r.icc?.family).toBe(false);
  });

  it('taxes', () => {
    const x = r.icc!.taxes;
    expect(x.incomeBase.amount).toBe(chf(4_603.45));
    expect(x.rebate.amount || 0).toBe(0);
    expect(x.cantonalIncome.amount).toBe(chf(5_708.3));
    expect(x.communalIncome.amount).toBe(chf(2_992.25));
    expect(x.wealthBase.amount).toBe(0);
    expect(x.total.amount).toBe(chf(8_700.55));
    expect(r.commune).toEqual({ bfs: 6458, name: 'Neuchâtel', rate: 6_500 });
  });

  it('federal column: 70,200 - 6,100 - 7,258 - 1,800 (premiums, at most) - 500', () => {
    expect(federal(r, '6.8')).toBe(chf(-1_800));
    expect(r.ifd?.incomeAfterDeductions.amount).toBe(chf(55_042));
    expect(r.ifd?.taxableIncome.amount).toBe(chf(54_542));
    expect(r.total).toBe(r.icc!.taxes.total.amount + r.ifd!.tax.amount);
  });

  it('every line cites its sources, and the church contribution is said to be voluntary', () => {
    for (const l of allLines(r)) expect(l.sources.length, l.label.en).toBeGreaterThan(0);
    expect(r.icc?.taxes.cantonalIncome.sources.join(' ')).toContain(
      'ne-na-coefficients-decree-rsn-631-00 art. 1',
    );
    expect(r.icc?.taxes.communalIncome.sources.join(' ')).toContain(
      'ne-na-tariff-coefficients-baremes-page',
    );
    expect(r.assumptions).toContainEqual(NOTE.churchVoluntary);
  });
});

describe('H2: married, two earners, two children of 3 and 9, La Chaux-de-Fonds', () => {
  // Person 1: 110,000 - 7,040 - 7,700 = 95,260. Car, no usable public transport, 18 km, 220 days:
  // 7,920 km x 0.60 = 4,752. Canteen: 220 x 7.50 = 1,650, at most 1,600. 3 % of 95,260 = 2,858.
  // 3a 7,258. Person 2: 50,000 - 3,200 - 2,500 = 44,300; public transport 1,200; 3 % = 1,329, at
  // least 2,000; 3a 3,000. Side job 6,000 (1.12), 20 % = 1,200 (6.5).
  // 6.9: the lower income after its costs, 50,300 - 4,400 = 45,900, x 25 %, at most 1,200.
  // 3.1: 1,500 + a child's 10 = 1,510. 6.8: premiums 9,000, at most 4,900 + 2 x 800 = 6,500.
  // 6.2: 3,000. 6.13: 9,000. Total income 147,070. Deductions 5,952 + 1,600 + 4,858 + 1,200 +
  // 1,200 + 10,258 + 6,500 + 3,000 + 9,000 = 43,568. 6.16: 103,502.
  // 6.17: 9,000 - 5 % of 103,502 (5,175) = 3,825. 6.18: 1,500. 6.19: 98,177. 7.1: nothing.
  // 7.2: 6,200 + 6,700 = 12,900. 85,277: taxable 85,200. The rate of 44,300 (52 %: 44,304):
  // (3,058 + 3,100 x 12.177 %) / 44,300 = 7.7551 %; 85,200 x that = 6,607.30.
  // Canton 124 %: 8,193.05, less the rebate of 2 x 200: 7,793.05. Commune 75 %: 4,955.475,
  // 4,955.50. Wealth 404,000 - 90,000 = 314,000, the rate of 163,000 (52 %: 163,280): 339 /
  // 163,000; 653.05. Canton 809.80, commune 489.80. Total 14,048.15.
  const r = computeReturn({
    taxYear: 2026,
    commune: 'La Chaux-de-Fonds',
    civilStatus: 'married',
    people: [
      {
        id: 'p1',
        employments: [
          {
            gross: amt(110_000),
            socialContributions: amt(7_040),
            pensionFund: amt(7_700),
            canteen: true,
          },
        ],
        commuteMode: { by: 'car', transitUsable: false, kmOneWay: 18, days: 220 },
        mealDays: 220,
        pillar3a: amt(7_258),
      },
      {
        id: 'p2',
        employments: [
          { gross: amt(50_000), socialContributions: amt(3_200), pensionFund: amt(2_500) },
          { gross: amt(6_000), side: true },
        ],
        commuteMode: { by: 'public_transport' },
        commuteCost: amt(1_200),
        pillar3a: amt(3_000),
      },
    ],
    children: [
      { custody: 'full', band: 'under4', childcare: amt(9_000) },
      { custody: 'full', band: 'under14' },
    ],
    household: {
      healthPremiums: amt(9_000),
      medicalCosts: amt(9_000),
      donations: amt(1_500),
      debtInterest: amt(3_000),
      debts: amt(90_000),
    },
    movable: [
      { owner: 'household', value: amt(400_000), income: amt(1_500) },
      { owner: 'child0', value: amt(4_000), income: amt(10) },
    ],
  });

  it('lines of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(find(r, '1.11', 'p1')).toBe(chf(95_260));
    expect(find(r, '1.11', 'p2')).toBe(chf(44_300));
    expect(find(r, '1.12', 'p2')).toBe(chf(6_000));
    expect(find(r, '3.1')).toBe(chf(1_510));
    expect(find(r, '6.4-trajet', 'p1')).toBe(chf(-4_752));
    expect(find(r, '6.4-trajet', 'p2')).toBe(chf(-1_200));
    expect(find(r, '6.4-repas', 'p1')).toBe(chf(-1_600));
    expect(find(r, '6.4-autres', 'p1')).toBe(chf(-2_858));
    expect(find(r, '6.4-autres', 'p2')).toBe(chf(-2_000));
    expect(find(r, '6.5', 'p2')).toBe(chf(-1_200));
    expect(find(r, '6.9')).toBe(chf(-1_200));
    expect(find(r, '6.8')).toBe(chf(-6_500));
    expect(find(r, '6.2')).toBe(chf(-3_000));
    expect(find(r, '6.13')).toBe(chf(-9_000));
    expect(r.icc?.netIncome.amount).toBe(chf(103_502));
    expect(find(r, '6.17')).toBe(chf(-3_825));
    expect(find(r, '6.18')).toBe(chf(-1_500));
    expect(find(r, '7.1')).toBe(0);
    expect(find(r, '7.2')).toBe(chf(-12_900));
    expect(r.icc?.taxableIncome.amount).toBe(chf(85_200));
    expect(r.icc?.family).toBe(true);
  });

  it('taxes, less the rebate of 200 per child', () => {
    const x = r.icc!.taxes;
    expect(x.incomeBase.amount).toBe(chf(6_607.3));
    expect(x.cantonalBeforeRebate.amount).toBe(chf(8_193.05));
    expect(x.rebate.amount).toBe(chf(-400));
    expect(x.cantonalIncome.amount).toBe(chf(7_793.05));
    expect(x.communalIncome.amount).toBe(chf(4_955.5));
    expect(x.wealthBase.amount).toBe(chf(653.05));
    expect(x.cantonalWealth.amount).toBe(chf(809.8));
    expect(x.communalWealth.amount).toBe(chf(489.8));
    expect(x.total.amount).toBe(chf(14_048.15));
  });

  it('federal column, with its own amounts', () => {
    // 6.4: person 1 7,920 km x 0.75 = 5,940, at most 3,300; person 2 1,200. 6.9: 50 % of 45,900 -
    // 3,000 (3a) = 21,450, at most 14,100. 6.8: 3,700 + 2 x 700 = 5,100. The others as above.
    // 147,070 - 4,500 - 1,600 - 4,858 - 1,200 - 14,100 - 10,258 - 5,100 - 3,000 - 9,000 = 93,454.
    // 6.17: 9,000 - 4,673 = 4,327. 6.18: 1,500. 7.2: 13,600. 7.1: 2,800. 71,227.
    expect(federal(r, '6.4-trajet')).toBe(chf(-4_500));
    expect(federal(r, '6.9')).toBe(chf(-14_100));
    expect(federal(r, '6.8')).toBe(chf(-5_100));
    expect(r.ifd?.incomeAfterDeductions.amount).toBe(chf(93_454));
    expect(federal(r, '6.17')).toBe(chf(-4_327));
    expect(federal(r, '7.2')).toBe(chf(-13_600));
    expect(federal(r, '7.1')).toBe(chf(-2_800));
    expect(r.ifd?.taxableIncome.amount).toBe(chf(71_227));
  });
});

describe('H3: a divorced parent living with a child of 15, a small income, Le Locle', () => {
  // 1.11: 33,000 - 2,000 - 1,000 = 30,000. 2.5: child support 6,000. Total 36,000. 6.4: bicycle
  // 700; 3 % of 30,000 = 900, at least 2,000. 6.8: 5,000 - 1,500 (subsidy) = 3,500, at most 2,500 +
  // 800 = 3,300. 6.16 = 6.19: 30,000. 7.1: under 48,000, 3,800. 7.2: 8,200. Taxable 18,000.
  // The rate of 9,300 (52 %: 9,360): 1,600 x 1.98 % = 31.68; / 9,300 x 18,000 = 61.316, 61.30.
  // Canton 124 %: 76.00, all of it the rebate (200, never below zero). Le Locle 69 %: 42.30.
  const r = computeReturn({
    taxYear: 2026,
    commune: 'Le Locle',
    civilStatus: 'divorced',
    people: [
      {
        id: 'p1',
        employments: [
          { gross: amt(33_000), socialContributions: amt(2_000), pensionFund: amt(1_000) },
        ],
        commuteMode: { by: 'bike' },
      },
    ],
    children: [{ custody: 'full', band: 'from14' }],
    household: {
      childSupportReceived: amt(6_000),
      healthPremiums: amt(5_000),
      healthSubsidy: amt(1_500),
    },
  });
  it('lines and taxes', () => {
    expect(r.unsupported).toEqual([]);
    expect(find(r, '2.5')).toBe(chf(6_000));
    expect(find(r, '6.4-trajet')).toBe(chf(-700));
    expect(find(r, '6.8')).toBe(chf(-3_300));
    expect(find(r, '7.1')).toBe(chf(-3_800));
    expect(find(r, '7.2')).toBe(chf(-8_200));
    expect(r.icc?.taxableIncome.amount).toBe(chf(18_000));
    const x = r.icc!.taxes;
    expect(x.incomeBase.amount).toBe(chf(61.3));
    expect(x.cantonalBeforeRebate.amount).toBe(chf(76));
    expect(x.rebate.amount).toBe(chf(-76));
    expect(x.cantonalIncome.amount).toBe(0);
    expect(x.communalIncome.amount).toBe(chf(42.3));
    expect(x.total.amount).toBe(chf(42.3));
  });
});

describe('H4: a retired couple, city of Neuchâtel', () => {
  // 2.1: 36,000; 2.2: 22,000. 6.8: nobody pays into a pension fund or 3a: premiums 9,000, at most
  // 6,125. 6.19: 51,875; 7.1: three whole 1,000 above 48,000: 3,800 - 600 = 3,200. 48,675: 48,600.
  // The rate of 25,200 (52 %: 25,272): (661 + 4,600 x 11.484 %) / 25,200 = 4.7193 %: 2,293.60.
  // Canton 2,844.05; city 1,490.85.
  const r = computeReturn({
    taxYear: 2026,
    commune: 6458,
    civilStatus: 'married',
    people: [{ id: 'p1', pensionAvs: amt(36_000), pensionOccupational: amt(22_000) }, { id: 'p2' }],
    household: { healthPremiums: amt(9_000) },
  });
  it('lines and taxes', () => {
    expect(r.unsupported).toEqual([]);
    expect(find(r, '6.8')).toBe(chf(-6_125));
    expect(find(r, '7.1')).toBe(chf(-3_200));
    expect(r.icc?.taxableIncome.amount).toBe(chf(48_600));
    expect(r.icc?.taxes.incomeBase.amount).toBe(chf(2_293.6));
    expect(r.icc?.taxes.cantonalIncome.amount).toBe(chf(2_844.05));
    expect(r.icc?.taxes.communalIncome.amount).toBe(chf(1_490.85));
  });
});

describe('parents taxed apart', () => {
  const parent = (more: Partial<NeEngineInput>): NeEngineInput => ({
    taxYear: 2026,
    commune: 'Boudry',
    civilStatus: 'divorced',
    people: [{ id: 'p1', employments: [{ gross: amt(80_000) }] }],
    children: [{ custody: 'shared', band: 'under14' }],
    household: { healthPremiums: amt(9_000) },
    ...more,
  });

  it('alternating custody without support: half the child deduction, the rate to the higher income', () => {
    // RELCdir art. 4: half of 6,700 each, half of the rebate, half of 800 on 6.8.
    const higher = computeReturn(parent({ childSupport: 'none', ifdParentalScale: true }));
    expect(higher.unsupported).toEqual([]);
    expect(find(higher, '7.2')).toBe(chf(-3_350));
    expect(find(higher, '6.8')).toBe(chf(-(3_125 + 400)));
    expect(higher.icc?.family).toBe(true);
    expect(higher.icc?.taxes.rebate.amount).toBe(chf(-100));
    const lower = computeReturn(parent({ childSupport: 'none', ifdParentalScale: false }));
    expect(find(lower, '7.2')).toBe(chf(-3_350));
    expect(lower.icc?.family).toBe(false);
  });

  it('who receives support counts the child in full, who pays it does not', () => {
    const receives = computeReturn(
      parent({ childSupport: 'receives', household: { childSupportReceived: amt(9_000) } }),
    );
    expect(find(receives, '7.2')).toBe(chf(-6_700));
    expect(receives.icc?.family).toBe(true);
    const pays = computeReturn(
      parent({ childSupport: 'pays', household: { childSupportPaid: amt(9_000) } }),
    );
    expect(find(pays, '7.2')).toBe(0);
    expect(find(pays, '6.10')).toBe(chf(-9_000));
    expect(pays.icc?.family).toBe(false);
  });

  it('not known who has the higher income: not computed', () => {
    const r = computeReturn(parent({ childSupport: 'none' }));
    expect(r.icc).toBeNull();
    expect(r.unsupported.length).toBeGreaterThan(0);
  });

  it('childcare above half the maximum in alternating custody, or with support paid: not computed', () => {
    const child = (care: number): Partial<NeEngineInput> => ({
      children: [{ custody: 'shared', band: 'under14', childcare: amt(care) }],
      childSupport: 'none',
      ifdParentalScale: true,
    });
    expect(find(computeReturn(parent(child(10_200))), '6.13')).toBe(chf(-10_200));
    expect(computeReturn(parent(child(10_300))).icc).toBeNull();
    expect(computeReturn(parent({ ...child(5_000), childSupport: 'pays' })).icc).toBeNull();
  });
});

describe('what is not computed', () => {
  it('a child whose age is not known: the deduction depends on it', () => {
    const r = computeReturn({
      taxYear: 2026,
      commune: 'Neuchâtel',
      civilStatus: 'married',
      people: [{ id: 'p1', employments: [{ gross: amt(80_000) }] }, { id: 'p2' }],
      children: [{ custody: 'full' }],
    });
    expect(r.icc).toBeNull();
    expect(r.ifd).toBeNull();
    expect(r.unsupported).toContainEqual(NOTE.childAge);
  });

  it('a commune that is not Neuchâtel’s, or another year', () => {
    const h: NeEngineInput = {
      taxYear: 2026,
      commune: 'Bienne',
      civilStatus: 'single',
      people: [{ id: 'p1' }],
    };
    expect(() => computeReturn(h)).toThrow(/Bienne/);
    expect(() => computeReturn({ ...h, taxYear: 2025 as never })).toThrow(/not supported/);
  });
});
