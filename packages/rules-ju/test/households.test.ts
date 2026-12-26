// Synthetic households (no real data), each derived by hand from the cited constants, line by line,
// in the comment above it. Amounts in CHF; the engine works in centimes. The unit tax is that of the
// 2026 scales (src/2026/tariffs.ts, compared with the canton's printed table and the federal
// calculator in the tests beside this one), times the State's 2.85 and the commune's quotité, each
// tax to the nearest 5 centimes (NOTE.rounding).
import { describe, expect, it } from 'vitest';
import { allLines, computeReturn, JuInputError, NOTE, type JuEngineInput } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Result = ReturnType<typeof computeReturn>;
const find = (r: Result, code: string, person?: string) =>
  r.icc?.items
    .filter((i) => i.code === code && (!person || i.person === person))
    .reduce((s, i) => s + i.amount, 0);
const federal = (r: Result, code: string, person?: string) =>
  r.ifd?.items
    .filter((i) => i.code === code && (!person || i.person === person))
    .reduce((s, i) => s + i.amount, 0);
const wealth = (r: Result, code: string) =>
  r.icc?.wealth.items.filter((i) => i.code === code).reduce((s, i) => s + i.amount, 0);

describe('J1: single, Delémont, employed full time, public transport, Catholic church tax', () => {
  // 100: 90,000 - 5,760 (box 9) - 4,240 (box 10.1) = 80,000. 340: 100.
  // 500: actual costs, travel 1,200 + 200 lunches x 15 (3,000, under 3,200) + 2,000 general costs =
  // 6,200, above the flat 20 % (at most 4,100). 520: 7,258. 525: premiums 5,000 + interest on
  // savings 100 = 5,100, at most 3,400.
  // 490: 80,100. 560: 80,100 - 6,200 - 7,258 - 3,400 = 63,242. 585: 500. 690: 62,742, 62,700.
  // Unit tax 7,800 x 1.667 % + 14,000 x 3.149 % + 21,800 x 4.029 % + 12,200 x 4.909 % = 2,048.106;
  // State x 2.85 = 5,837.10; Delémont x 1.90 = 3,891.40. Wealth 40,000 - 28,500: 11,000, under
  // 58,000. Church 6.40 % of 5,837.10 = 373.57, 373.55. Total 10,102.05.
  // Federal: the costs without the general 2,000 but with 3 % of 80,000 = 2,400; 525 at most 1,800:
  // 80,100 - 1,200 - 3,000 - 2,400 - 7,258 - 1,800 = 64,442, less the donation: 63,942.
  const input: JuEngineInput = {
    taxYear: 2026,
    commune: 'Delémont',
    civilStatus: 'single',
    church: { p1: 'catholic' },
    people: [
      {
        id: 'p1',
        workRate: 100,
        employments: [
          { gross: amt(90_000), socialContributions: amt(5_760), pensionFund: amt(4_240) },
        ],
        commuteMode: { by: 'public_transport' },
        commuteCost: amt(1_200),
        mealDays: 200,
        pillar3a: amt(7_258),
      },
    ],
    household: {
      healthPremiums: amt(5_000),
      savingsInterest: amt(100),
      donations: amt(500),
    },
    movable: [{ owner: 'p1', value: amt(40_000), income: amt(100) }],
  };
  const r = computeReturn(input);

  it('lines of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(find(r, '100')).toBe(chf(80_000));
    expect(find(r, '340')).toBe(chf(100));
    expect(find(r, '500')).toBe(chf(-6_200));
    expect(find(r, '520')).toBe(chf(-7_258));
    expect(find(r, '525')).toBe(chf(-3_400));
    expect(find(r, '585')).toBe(chf(-500));
    expect(r.icc?.grossIncome.amount).toBe(chf(80_100));
    expect(r.icc?.netIncome.amount).toBe(chf(63_242));
    expect(r.icc?.incomeAfterCosts.amount).toBe(chf(62_742));
    expect(r.icc?.taxableIncome.amount).toBe(chf(62_700));
    expect(r.icc?.family).toBe(false);
    expect(wealth(r, '860')).toBe(chf(-28_500));
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(11_000));
  });

  it('taxes', () => {
    const x = r.icc!.taxes;
    expect(x.cantonalIncome.amount).toBe(chf(5_837.1));
    expect(x.communalIncome.amount).toBe(chf(3_891.4));
    expect(x.cantonalWealth.amount).toBe(0);
    expect(x.communalWealth.amount).toBe(0);
    expect(x.church?.amount).toBe(chf(373.55));
    expect(x.total.amount).toBe(chf(10_102.05));
    expect(r.total).toBe(x.total.amount + r.ifd!.tax.amount);
    expect(r.commune).toEqual({ bfs: 6711, name: 'Delémont', rate: 190 });
    expect(r.unverifiedRules).toEqual([NOTE.rounding]);
    expect(r.notCounted).toContainEqual(NOTE.dependents);
  });

  it('the federal tax takes the actual costs with its own flat 3 %', () => {
    expect(r.ifd?.netIncome.amount).toBe(chf(63_942));
    expect(r.ifd?.taxableIncome.amount).toBe(chf(63_942));
    expect(federal(r, '500')).toBe(chf(-6_600));
    expect(federal(r, '525')).toBe(chf(-1_800));
  });

  it('every line cites its sources', () => {
    for (const l of allLines(r)) expect(l.sources.length, l.label.en).toBeGreaterThan(0);
  });

  it('the same household by its commune number, and without the church tax', () => {
    expect(computeReturn({ ...input, commune: 6711 }).icc?.taxes.total.amount).toBe(chf(10_102.05));
    const noChurch = { ...input };
    delete noChurch.church;
    const n = computeReturn(noChurch);
    expect(n.icc?.taxes.total.amount).toBe(chf(10_102.05 - 373.55));
    expect(n.icc?.taxes.church).toBeNull();
    expect(n.notCounted).toContainEqual(NOTE.churchNotAsked);
  });

  it('premiums under the maximum: life insurance and savings interest would count too', () => {
    const paid = (more: object) =>
      computeReturn({ ...input, household: { healthPremiums: amt(3_000), ...more } });
    expect(find(paid({}), '525')).toBe(chf(-3_000));
    expect(paid({}).notCounted).toContainEqual(NOTE.insuranceBelow);
    const life = paid({ lifeInsurancePremiums: amt(200) });
    expect(find(life, '525')).toBe(chf(-3_200));
    expect(life.notCounted).not.toContainEqual(NOTE.insuranceBelow);
    expect(computeReturn(input).notCounted).not.toContainEqual(NOTE.insuranceBelow);
  });

  it('half a job halves the general costs; without the work rate the tax waits for it', () => {
    const [p] = input.people;
    const half = computeReturn({ ...input, people: [{ ...p!, workRate: 50 }] });
    expect(find(half, '500')).toBe(chf(-5_200));
    const unknown = { ...p! };
    delete unknown.workRate;
    const open = computeReturn({ ...input, people: [unknown] });
    expect(open.icc).toBeNull();
    expect(open.unsupported).toContainEqual(NOTE.workRate);
  });
});

describe('J2: married, two earners, three children, Porrentruy', () => {
  // Person 1: 110,000 - 7,040 - 7,700 = 95,260. Car, no usable public transport, 20 km, 220 days:
  // 8,800 km, all at 0.65 = 5,720; canteen 220 x 7.50 = 1,650, at most 1,600; general 2,000: 9,320.
  // Person 2 at 50 %: 50,000 - 3,200 - 2,500 = 44,300; a bike 700 + general 1,000 = 1,700, so the
  // flat 20 % (8,860), at most 4,100. 505: 2,700 (the lower income after its costs and 3a, 37,200).
  // 520: 7,258 + 3,000. 525: 14,000 - 1,000 subsidy + 500 life + 200 interest = 13,700, at most
  // 6,800 + 2 x 1,020 + 3,400 (the eldest, 19, studies) = 12,240. 530: 3,000. 555: 9,000.
  // 490: 95,260 + 44,300 + 600 = 140,160. 560: 140,160 - 13,420 - 2,700 - 10,258 - 12,240 - 3,000 -
  // 9,000 = 89,542. 580: 9,000 - 5 % (4,477) = 4,523. 585: 1,500. 590: 83,519.
  // 620: 3 x 6,400 = 19,200. 680: 3,700. 690: 60,619, 60,600.
  // Unit tax, family: 6,200 x 0.880 % + 9,300 x 2.269 % + 20,300 x 3.242 % + 12,200 x 4.122 % =
  // 1,426.587; State 4,065.75 (4,065.773); Porrentruy x 2.05 = 2,924.50.
  // Wealth 340,000 - 20,000 = 320,000, less 57,000 and 3 x 28,500: 177,500, 177,000; unit
  // 112,000 x 0.50 + 65,000 x 0.75 per mille = 104.75; State 298.55, commune 214.75. Total 7,503.55.
  // Federal: travel at most 3,300, 3 % of 95,260 = 2,858; person 2, 700 + 2,000; two earners 50 % of
  // 38,600, at most 14,100; 525 at most 3,700 + 3 x 700 = 5,800: 87,544. Medical 9,000 - 4,377 =
  // 4,623, donation 1,500: 81,421. Children 20,400, married 2,800: 58,221.
  const input: JuEngineInput = {
    taxYear: 2026,
    commune: 'Porrentruy',
    civilStatus: 'married',
    people: [
      {
        id: 'p1',
        workRate: 100,
        employments: [
          {
            gross: amt(110_000),
            socialContributions: amt(7_040),
            pensionFund: amt(7_700),
            canteen: true,
          },
        ],
        commuteMode: { by: 'car', transitUsable: false, kmOneWay: 20, days: 220 },
        mealDays: 220,
        pillar3a: amt(7_258),
      },
      {
        id: 'p2',
        workRate: 50,
        employments: [
          { gross: amt(50_000), socialContributions: amt(3_200), pensionFund: amt(2_500) },
        ],
        commuteMode: { by: 'bike' },
        pillar3a: amt(3_000),
      },
    ],
    children: [
      { custody: 'full', age: 'young', under14: false },
      { custody: 'full', age: 'child', under14: false },
      { custody: 'full', age: 'child', under14: true, childcare: amt(9_000) },
    ],
    household: {
      healthPremiums: amt(14_000),
      healthSubsidy: amt(1_000),
      lifeInsurancePremiums: amt(500),
      savingsInterest: amt(200),
      medicalCosts: amt(9_000),
      donations: amt(1_500),
      debtInterest: amt(3_000),
      debts: amt(20_000),
    },
    movable: [{ owner: 'household', value: amt(340_000), income: amt(600) }],
  };
  const r = computeReturn(input);

  it('lines of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(find(r, '500', 'p1')).toBe(chf(-9_320));
    expect(find(r, '500', 'p2')).toBe(chf(-4_100));
    expect(find(r, '505')).toBe(chf(-2_700));
    expect(find(r, '520')).toBe(chf(-10_258));
    expect(find(r, '525')).toBe(chf(-12_240));
    expect(find(r, '530')).toBe(chf(-3_000));
    expect(find(r, '555')).toBe(chf(-9_000));
    expect(r.icc?.netIncome.amount).toBe(chf(89_542));
    expect(find(r, '580')).toBe(chf(-4_523));
    expect(find(r, '620')).toBe(chf(-19_200));
    expect(find(r, '680')).toBe(chf(-3_700));
    expect(find(r, '670')).toBe(0);
    expect(r.icc?.taxableIncome.amount).toBe(chf(60_600));
    expect(r.icc?.family).toBe(true);
    expect(wealth(r, '860')).toBe(chf(-57_000));
    expect(wealth(r, '870')).toBe(chf(-85_500));
    expect(r.icc?.wealth.taxableWealth.amount).toBe(chf(177_000));
  });

  it('taxes', () => {
    const x = r.icc!.taxes;
    expect(x.cantonalIncome.amount).toBe(chf(4_065.75));
    expect(x.communalIncome.amount).toBe(chf(2_924.5));
    expect(x.cantonalWealth.amount).toBe(chf(298.55));
    expect(x.communalWealth.amount).toBe(chf(214.75));
    expect(x.total.amount).toBe(chf(7_503.55));
    expect(r.unverifiedRules).toContainEqual(NOTE.carRate);
  });

  it('the federal lines', () => {
    expect(federal(r, '500', 'p1')).toBe(chf(-3_300 - 1_600 - 2_858));
    expect(federal(r, '500', 'p2')).toBe(chf(-700 - 2_000));
    expect(federal(r, '505')).toBe(chf(-14_100));
    expect(federal(r, '525')).toBe(chf(-5_800));
    expect(r.ifd?.incomeAfterDeductions.amount).toBe(chf(87_544));
    expect(r.ifd?.netIncome.amount).toBe(chf(81_421));
    expect(r.ifd?.taxableIncome.amount).toBe(chf(58_221));
  });
});

describe('two earners, one better off with the flat amount and the other with the actual costs', () => {
  // p1 as in J1: 6,200 of actual costs, above 4,100. p2, no travel and no lunches: the flat 20 %.
  const job = (gross: number) => ({
    workRate: 100,
    employments: [{ gross: amt(gross) }],
  });
  const costs = (meals: [number, number]) =>
    computeReturn({
      taxYear: 2026,
      commune: 'Delémont',
      civilStatus: 'married',
      church: { p1: 'none', p2: 'none' },
      people: [
        { id: 'p1', ...job(80_000), mealDays: meals[0] },
        { id: 'p2', ...job(50_000), mealDays: meals[1] },
      ],
    }).assumptions.filter((n) => n.en.startsWith('Professional costs (code 500)'));

  it('says it in one sentence, never that both are the better one for "you"', () => {
    expect(costs([200, 0])).toEqual([NOTE.costsDiffer]);
    expect(costs([200, 200])).toEqual([NOTE.actualCosts]);
    expect(costs([0, 0])).toEqual([NOTE.flatChosen]);
  });
});

describe('J3: a parent alone with a child, Saignelégier, 60 % job, child support received', () => {
  // 100: 52,000 - 3,328 - 2,072 = 46,600. 260: 9,600. 500: travel 800 + general 2,000 x 60 % =
  // 2,000, below the flat 20 %, at most 4,100. 525: 4,200 - 1,800 subsidy = 2,400 (at most 4,420).
  // 555: 3,000. 560 = 590: 56,200 - 9,500 = 46,700. 610: 2,700. 620: 5,700. 690: 38,300.
  // Unit tax, family: 54.56 + 211.017 + 10,200 x 3.242 % = 596.261; State 1,699.35; commune x 2.30 =
  // 1,371.40. Total 3,070.75.
  const input: JuEngineInput = {
    taxYear: 2026,
    commune: 'Saignelégier',
    civilStatus: 'single',
    people: [
      {
        id: 'p1',
        workRate: 60,
        employments: [
          { gross: amt(52_000), socialContributions: amt(3_328), pensionFund: amt(2_072) },
        ],
        commuteMode: { by: 'public_transport' },
        commuteCost: amt(800),
      },
    ],
    children: [{ custody: 'shared', under14: true, childcare: amt(3_000) }],
    childSupport: 'receives',
    household: {
      childSupportReceived: amt(9_600),
      healthPremiums: amt(4_200),
      healthSubsidy: amt(1_800),
    },
  };

  it('has the family scale, the child in full and the deduction for a working parent', () => {
    const r = computeReturn(input);
    expect(r.unsupported).toEqual([]);
    expect(find(r, '260')).toBe(chf(9_600));
    expect(find(r, '500')).toBe(chf(-4_100));
    expect(find(r, '525')).toBe(chf(-2_400));
    expect(find(r, '555')).toBe(chf(-3_000));
    expect(find(r, '610')).toBe(chf(-2_700));
    expect(find(r, '620')).toBe(chf(-5_700));
    expect(r.icc?.taxableIncome.amount).toBe(chf(38_300));
    expect(r.icc?.taxes.cantonalIncome.amount).toBe(chf(1_699.35));
    expect(r.icc?.taxes.communalIncome.amount).toBe(chf(1_371.4));
    expect(r.icc?.taxes.total.amount).toBe(chf(3_070.75));
    expect(r.assumptions).toContainEqual(NOTE.alone);
  });

  it('living with another adult: the scale of a person alone, and no deduction 610', () => {
    const r = computeReturn({ ...input, aloneWithChildren: false });
    expect(r.icc?.family).toBe(false);
    expect(find(r, '610')).toBe(0);
    expect(find(r, '620')).toBe(chf(-5_700));
    expect(r.assumptions).toContainEqual(NOTE.withPartner);
  });
});

describe('J4: a retired couple, Porrentruy', () => {
  // 200: 22,680 + 18,000. 220: 10,000. 340: 1,200. 490: 51,880. 525: 11,000 + 800 interest, at most
  // 6,800 + 2 x 790 (neither pays into a pension fund or 3a) = 8,380. 560 = 590: 43,500.
  // Wealth 300,000 - 57,000 = 243,000. 670: 43,500 + 3 % x (243,000 - 114,000) = 47,370; two
  // pensions, 10,300 less 540 for each started 860 above 37,100: 12 steps, 3,820, 3,800.
  // 680: 3,700. 690: 36,000. Unit 54.56 + 211.017 + 7,900 x 3.242 % = 521.695: State 1,486.85,
  // commune 1,069.45. Wealth unit 56 + 131,000 x 0.75 per mille = 154.25: 439.60 and 316.20.
  const r = computeReturn({
    taxYear: 2026,
    commune: 'Porrentruy',
    civilStatus: 'married',
    people: [
      { id: 'p1', pensionAvs: amt(22_680), pensionOccupational: amt(10_000) },
      { id: 'p2', pensionAvs: amt(18_000) },
    ],
    household: { healthPremiums: amt(11_000), savingsInterest: amt(800) },
    movable: [{ owner: 'household', value: amt(300_000), income: amt(1_200) }],
  });

  it('the pensioners’ deduction falls with the income and the wealth', () => {
    expect(r.unsupported).toEqual([]);
    expect(find(r, '200')).toBe(chf(40_680));
    expect(find(r, '220')).toBe(chf(10_000));
    expect(find(r, '525')).toBe(chf(-8_380));
    expect(find(r, '670')).toBe(chf(-3_800));
    expect(find(r, '680')).toBe(chf(-3_700));
    expect(r.icc?.taxableIncome.amount).toBe(chf(36_000));
    const x = r.icc!.taxes;
    expect(x.cantonalIncome.amount).toBe(chf(1_486.85));
    expect(x.communalIncome.amount).toBe(chf(1_069.45));
    expect(x.cantonalWealth.amount).toBe(chf(439.6));
    expect(x.communalWealth.amount).toBe(chf(316.2));
    expect(x.total.amount).toBe(chf(3_312.1));
  });
});

describe('J5: parents apart with joint authority and no child support, Delémont', () => {
  // 100: 68,000 - 4,352 - 3,648 = 60,000. 500: at home, general 2,000, below the flat 4,100.
  // 525: 5,000, at most 3,400 + half of 1,020 = 3,910. 555: 8,000 paid, at most half of 10,600 =
  // 5,300. 560 = 590: 46,690. 610: 2,700, each parent. 620: half of 5,700 = 2,850. 690: 41,100.
  // Family scale: 54.56 + 211.017 + 13,000 x 3.242 % = 687.037: 1,958.05 and 1,305.35.
  // Scale of a person alone: 130.026 + 440.86 + 12,400 x 4.029 % = 1,070.482: 3,050.85, 2,033.90.
  const input: JuEngineInput = {
    taxYear: 2026,
    commune: 'Delémont',
    civilStatus: 'single',
    people: [
      {
        id: 'p1',
        workRate: 100,
        employments: [
          { gross: amt(68_000), socialContributions: amt(4_352), pensionFund: amt(3_648) },
        ],
        commuteMode: { by: 'home' },
      },
    ],
    children: [{ custody: 'shared', under14: true, childcare: amt(8_000) }],
    childSupport: 'none',
    household: { healthPremiums: amt(5_000) },
    movable: [{ owner: 'p1', value: amt(200_000), income: amt(0) }],
  };

  it('halves for each parent, the family scale for the one with the lower income', () => {
    const r = computeReturn({ ...input, familyScaleParent: true });
    expect(r.unsupported).toEqual([]);
    expect(find(r, '525')).toBe(chf(-3_910));
    expect(find(r, '555')).toBe(chf(-5_300));
    expect(find(r, '610')).toBe(chf(-2_700));
    expect(find(r, '620')).toBe(chf(-2_850));
    expect(r.icc?.taxableIncome.amount).toBe(chf(41_100));
    expect(r.icc?.taxes.cantonalIncome.amount).toBe(chf(1_958.05));
    expect(r.icc?.taxes.communalIncome.amount).toBe(chf(1_305.35));
    expect(wealth(r, '870')).toBe(chf(-14_250));
    expect(r.unverifiedRules).toContainEqual(NOTE.parentalScale);
    expect(r.unverifiedRules).toContainEqual(NOTE.sharedWealth);
    // The federal parental scale and the whole reduction per child go with it.
    expect(federal(r, '620')).toBe(chf(-3_400));
    expect(r.ifd?.childReduction.amount).toBeLessThan(0);
  });

  it('the other parent has the scale of a person alone', () => {
    const r = computeReturn({ ...input, familyScaleParent: false });
    expect(find(r, '620')).toBe(chf(-2_850));
    expect(r.icc?.taxes.cantonalIncome.amount).toBe(chf(3_050.85));
    expect(r.icc?.taxes.communalIncome.amount).toBe(chf(2_033.9));
    expect(r.ifd!.childReduction.amount + 0).toBe(0);
  });

  it('waits for who has the family scale, and for the child support', () => {
    expect(computeReturn(input).unsupported).toContainEqual(NOTE.familyScale);
    const open = { ...input };
    delete open.childSupport;
    expect(computeReturn(open).unsupported).toContainEqual(NOTE.childSupport);
  });

  it('the parent who pays child support has none of them, and deducts it', () => {
    const r = computeReturn({
      ...input,
      childSupport: 'pays',
      visitingChildren: true,
      household: { ...input.household, childSupportPaid: amt(12_000) },
    });
    expect(find(r, '545')).toBe(chf(-12_000));
    expect(find(r, '555')).toBe(0);
    expect(find(r, '600')).toBe(chf(-1_800));
    expect(find(r, '610')).toBe(0);
    expect(find(r, '620')).toBe(0);
    expect(r.icc?.family).toBe(false);
    expect(r.notCounted).toContainEqual(NOTE.childcarePays);
  });
});

describe('small jobs and unusual costs', () => {
  const base: JuEngineInput = {
    taxYear: 2026,
    commune: 'Delémont',
    civilStatus: 'single',
    people: [{ id: 'p1' }],
  };
  const one = (p: Omit<JuEngineInput['people'][number], 'id'>) =>
    computeReturn({ ...base, people: [{ id: 'p1', ...p }] });

  it('a side job beside a main one: 20 % between 800 and 2,400, with the actual costs', () => {
    // Actual: 2,000 general + 1,000 extras + 20 % of 6,000 = 1,200: 4,200, above the flat 4,100.
    const r = one({
      workRate: 100,
      employments: [{ gross: amt(70_000) }, { gross: amt(6_000), side: true }],
      otherProfessionalCosts: amt(1_000),
    });
    expect(find(r, '110')).toBe(chf(6_000));
    expect(find(r, '500')).toBe(chf(-4_200));
  });

  it('the costs never exceed the salary, and the tax of a small job is computed', () => {
    const r = one({ workRate: 10, employments: [{ gross: amt(1_500) }] });
    expect(r.unsupported).toEqual([]);
    expect(find(r, '500')).toBe(chf(-300));
    expect(r.icc?.taxes.total.amount).toBe(0);
  });

  it('box 10.2: the buy-in taken from the salary is income on 100 and a deduction on 515', () => {
    const r = one({
      workRate: 100,
      employments: [
        { gross: amt(100_000), socialContributions: amt(6_400), pensionBuyIn: amt(5_000) },
      ],
      pensionBuyIn: amt(2_000),
    });
    expect(find(r, '100')).toBe(chf(93_600));
    expect(find(r, '515')).toBe(chf(-7_000));
  });

  it('refuses a household it can’t read', () => {
    expect(() => computeReturn({ ...base, commune: 'Lausanne' })).toThrow(JuInputError);
    expect(() => computeReturn({ ...base, people: [{ id: 'p2' }] })).toThrow(JuInputError);
  });
});
