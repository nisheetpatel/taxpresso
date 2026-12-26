// Synthetic households (no real person), each derived by hand in the comments from the documents: the
// canton's table of the 2026 amounts (vs-2026-deductions-forfaitaires), the law (LF,
// vs-2026-law-loi-fiscale), the 2025 guide and form. The scales themselves are checked in
// tariffs.test.ts and estv-golden.test.ts. Amounts in CHF in the comments, centimes in the code.
import { describe, expect, it } from 'vitest';
import {
  communeByBfs,
  computeReturn,
  incomeTax,
  NOTE,
  vsParamsFor,
  type Item,
  type VsEngineInput,
  type VsTaxResult,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
/** The object without a key, as when a question is open. */
const without = <T extends object, K extends keyof T>(o: T, key: K): Omit<T, K> =>
  Object.fromEntries(Object.entries(o).filter(([k]) => k !== key)) as Omit<T, K>;
const amt = (francs: number) => ({ value: chf(francs) });
const P = vsParamsFor(2026);
const SION = 6266;
const BRIG = 6002;

/** The amount of an item by line and person (household if not given), 0 without one. */
function line(r: VsTaxResult, code: string, person?: Item['person']) {
  const items = [
    ...(r.icc?.items ?? []),
    ...(r.icc?.professional ?? []),
    ...(r.icc?.wealth.items ?? []),
  ];
  const found = items.filter(
    (i) => i.code === code && (person === undefined || i.person === person),
  );
  if (found.length > 1) throw new Error(`${code} ${person ?? ''}: ${found.length} items`);
  return (found[0]?.amount ?? 0) / 100;
}

const cantonal = (income: number) => incomeTax(P.income.canton.value, chf(income));
/** The communal tax before the cut, to 5 centimes. */
const communal = (bfs: number, income: number) => {
  const c = communeByBfs(2026, bfs)!;
  const by = incomeTax({ ...P.income.communes.value, index: c.index }, chf(income));
  return Math.round((by * c.coefficient) / 100 / 5) * 5;
};

describe('a single person in Sion', () => {
  // Salary: gross 85,000, box 9 5,440, box 10.1 5,100: net salary (310) 74,460.
  // Costs (annex 5): public transport 1,000; lunch 200 days x 15 = 3,000 (at most 3,200); others 3 %
  // of 74,460 = 2,234: 6,234 (1910). Pillar 3a (2210) 7,258, the limit with a pension fund.
  // Accounts (1210) 50; keeping them, 1 per mille of 60,000 (1800): 60.
  // 1600 = 74,510; 2300 = 60 + 6,234 + 7,258 = 13,552; 2400 = 60,958.
  // Insurance (2560): 4,800 + 50 = 4,850, at most 3,800. Donations (2570): 400, at most 20 % of 2400.
  // Illness (2565): 2 % of 60,958 - 3,800 - 400 = 56,758: 1,135; 1,500 - 1,135 = 365.
  // 2600 = 60,958 - 3,800 - 400 - 365 = 56,393: no modest income deduction (above 35,470).
  // Wealth: 60,000 - 45,000 = 15,000 at 1.2 per mille = 18; Sion x 1.1 = 19.80. Personal tax 24.
  const input: VsEngineInput = {
    taxYear: 2026,
    commune: SION,
    civilStatus: 'single',
    living: 'alone',
    people: [
      {
        id: 'p1',
        employments: [
          { gross: amt(85_000), socialContributions: amt(5_440), pensionFund: amt(5_100) },
        ],
        commuteMode: { by: 'public_transport' },
        commuteCost: amt(1_000),
        mealDays: 200,
        pillar3a: amt(7_258),
      },
    ],
    household: {
      healthPremiums: amt(4_800),
      savingsInterest: amt(50),
      medicalCosts: amt(1_500),
      donations: amt(400),
    },
    movable: [{ owner: 'p1', value: amt(60_000), income: amt(50) }],
  };
  const r = computeReturn(input);

  it('gives the lines and subtotals of the return', () => {
    expect(r.unsupported).toEqual([]);
    expect(line(r, '310')).toBe(74_460);
    expect(line(r, '1910')).toBe(-6_234);
    expect([line(r, '1910.1'), line(r, '1910.2'), line(r, '1910.5')]).toEqual([
      -1_000, -3_000, -2_234,
    ]);
    expect(line(r, '1800')).toBe(-60);
    expect(line(r, '2210')).toBe(-7_258);
    expect(line(r, '2560')).toBe(-3_800);
    expect(line(r, '2565a')).toBe(-365);
    expect(line(r, '2570a')).toBe(-400);
    const x = r.icc!;
    expect(x.grossIncome.amount).toBe(chf(74_510));
    expect(x.totalDeductions.amount).toBe(-chf(13_552));
    expect(x.netIncome.amount).toBe(chf(60_958));
    expect(x.netTaxableIncome.amount).toBe(chf(56_393));
    expect(x.taxableIncome.amount).toBe(chf(56_393));
  });

  it('gives the taxes', () => {
    const x = r.icc!.taxes;
    expect(x.cantonalIncome.amount).toBe(cantonal(56_300));
    expect(x.communalIncome.amount).toBe(communal(SION, 56_300));
    expect(x.cantonalWealth.amount).toBe(chf(18));
    expect(x.communalWealth.amount).toBe(chf(19.8));
    expect(x.personal.amount).toBe(chf(24));
    expect(x.cantonalIncome.amount).toBe(chf(3_224.05));
    expect(x.communalIncome.amount).toBe(chf(3_353.8));
    expect(x.total.amount).toBe(chf(3_224.05 + 3_353.8 + 18 + 19.8 + 24));
    expect(r.commune).toEqual({ bfs: SION, name: 'Sion', rate: 11_000, index: 176 });
  });

  it('adds the church tax of Sion for a Catholic, 3 % of the communal tax, and says so otherwise', () => {
    // 3 % of 3,353.80 = 100.614: 100.60; of 19.80: 0.594: 0.60.
    const catholic = computeReturn({ ...input, church: { p1: 'catholic' } });
    const x = catholic.icc!.taxes;
    expect(x.churchIncome?.amount).toBe(chf(100.6));
    expect(x.churchWealth?.amount).toBe(chf(0.6));
    expect(x.total.amount - r.icc!.taxes.total.amount).toBe(chf(101.2));
    expect(r.notCounted).toContainEqual(NOTE.churchOpen);
    expect(catholic.notCounted).not.toContainEqual(NOTE.churchOpen);
    const reformed = computeReturn({ ...input, church: { p1: 'reformed' } });
    expect(reformed.icc!.taxes.churchIncome).toBeUndefined();
    expect(reformed.notCounted).toContainEqual(NOTE.churchReformed);
    const none = computeReturn({ ...input, church: { p1: 'none' } });
    expect(none.icc!.taxes.total.amount).toBe(r.icc!.taxes.total.amount);
    // Brig-Glis levies none: nothing to ask, nothing to say.
    const brig = computeReturn({ ...input, commune: BRIG, church: { p1: 'catholic' } });
    expect(brig.icc!.taxes.churchIncome).toBeUndefined();
    expect(brig.notCounted).not.toContainEqual(NOTE.churchOpen);
  });
});

describe('a married couple with two children in Brig-Glis', () => {
  // Taxpayer: net salary 94,160. By car, no usable public transport: 20 km x 2 x 200 days = 8,000 km
  // x 0.75 = 6,000; lunch with a canteen 180 x 7.50 = 1,350; 3 % = 2,825 (2,824.80): 10,175.
  // Spouse: net salary 40,320; bike 700; 3 % is 1,210, so the minimum 2,000: 2,700.
  // Pillar 3a 7,258 and 3,000. Debt interest 1,500 (at most 900 + 50,000). Securities 180,000: 180.
  // 1600 = 94,160 + 40,320 + 900 = 135,380; 2300 = 10,175 + 2,700 + 10,258 + 1,500 + 180 = 24,813;
  // 2400 = 110,567. Children: 7,860 (under 6) + 8,940 (6 to 15) = 16,800. Childcare 12,000 for one
  // child, at most 10,000. Second earner: 40,320 - 2,700 = 37,620, at most 7,000. Insurance 12,000,
  // at most 7,600 + 2 x 1,130 = 9,860. 2600 = 110,567 - 43,660 = 66,907.
  // Canton: the tax on 66,900, less 35 % (680 to 4,900), less 2 x 300. Commune: less 35 %.
  // Wealth: 180,000 + 20,000 - 40,000 - 90,000 = 70,000 at 1.7 per mille = 119, twice.
  const input: VsEngineInput = {
    taxYear: 2026,
    commune: BRIG,
    civilStatus: 'married',
    people: [
      {
        id: 'p1',
        employments: [
          {
            gross: amt(110_000),
            socialContributions: amt(7_040),
            pensionFund: amt(8_800),
            canteen: true,
          },
        ],
        commuteMode: { by: 'car', transitUsable: false, kmOneWay: 20, days: 200 },
        mealDays: 180,
        pillar3a: amt(7_258),
      },
      {
        id: 'p2',
        employments: [
          { gross: amt(45_000), socialContributions: amt(2_880), pensionFund: amt(1_800) },
        ],
        commuteMode: { by: 'bike' },
        pillar3a: amt(3_000),
      },
    ],
    children: [
      { custody: 'full', band: 'under6', childcare: amt(12_000) },
      { custody: 'full', band: 'from6', under14: true },
    ],
    household: {
      healthPremiums: amt(12_000),
      debtInterest: amt(1_500),
      debts: amt(40_000),
      vehicles: amt(20_000),
    },
    movable: [{ owner: 'household', value: amt(180_000), income: amt(900) }],
  };
  const r = computeReturn(input);

  it('gives the lines and subtotals of the return', () => {
    expect(line(r, '1910')).toBe(-10_175);
    expect(line(r, '1920')).toBe(-2_700);
    expect(line(r, '2510')).toBe(-16_800);
    expect(line(r, '2512')).toBe(-10_000);
    expect(line(r, '2520')).toBe(-7_000);
    expect(line(r, '2560')).toBe(-9_860);
    expect(line(r, '3900')).toBe(-90_000);
    const x = r.icc!;
    expect(x.grossIncome.amount).toBe(chf(135_380));
    expect(x.netIncome.amount).toBe(chf(110_567));
    expect(x.taxableIncome.amount).toBe(chf(66_907));
    expect(x.wealth.taxableWealth.amount).toBe(chf(70_000));
  });

  it('gives the taxes: the cut on each, CHF 300 per child on the canton’s only', () => {
    const x = r.icc!.taxes;
    const cut = (tax: number) => Math.round((tax * 0.35) / 5) * 5;
    const c = cantonal(66_900);
    const m = communal(BRIG, 66_900);
    expect(x.cantonalIncome.amount).toBe(c - cut(c) - chf(600));
    expect(x.communalIncome.amount).toBe(m - cut(m));
    expect(x.cantonalIncome.amount).toBe(chf(2_211.7));
    expect(x.communalIncome.amount).toBe(chf(2_625.8));
    expect(x.cantonalWealth.amount).toBe(chf(119));
    expect(x.total.amount).toBe(chf(2_211.7 + 2_625.8 + 119 + 119 + 24));
  });

  it('looks after its children itself: 3,130 for a child without childcare, the higher for the other', () => {
    // The law gives one or the other per child (LF art. 29 al. 1 let. l): 10,000 and 3,130.
    const own = computeReturn({ ...input, ownChildcare: true });
    expect([line(own, '2512'), line(own, '2512a')]).toEqual([-10_000, -3_130]);
    expect(own.unverifiedRules).toContainEqual(NOTE.childcareLaw);
  });

  it('a third child adds 1,240, and childcare for the household as a whole is asked per child', () => {
    const third = computeReturn({
      ...input,
      children: [...input.children!, { custody: 'full', band: 'from16' }],
    });
    // 7,860 + 8,940 + 11,930 + 1,240 = 29,970.
    expect(line(third, '2510')).toBe(-29_970);
    const whole = computeReturn({
      ...input,
      children: input.children!.map((c) => without(c, 'childcare')),
      household: { ...input.household, childcare: amt(16_000) },
    });
    expect(whole.icc).toBeNull();
    expect(whole.unsupported).toEqual([NOTE.childcareSplit]);
  });
});

/** Someone with one salary and nothing else. */
const alone = (gross: number, more: Partial<VsEngineInput> = {}): VsEngineInput => ({
  taxYear: 2026,
  commune: SION,
  civilStatus: 'single',
  living: 'alone',
  people: [{ id: 'p1', employments: [{ gross: amt(gross) }] }],
  ...more,
});

describe('a modest income (LF art. 32 al. 3 let. b and c)', () => {
  // 32,000 less 2,000 (3 % is 960, the minimum counts): 30,000: the table takes 8,500 off (29,151 to
  // 30,730), so 21,500.
  it('takes the table’s amount off for someone who lives alone or with others', () => {
    for (const living of ['alone', 'others'] as const) {
      const r = computeReturn(alone(32_000, { living }));
      expect(line(r, '2600b')).toBe(-8_500);
      expect(r.icc!.netTaxableIncome.amount).toBe(chf(30_000));
      expect(r.icc!.taxableIncome.amount).toBe(chf(21_500));
      expect(r.icc!.taxes.cantonalIncome.amount).toBe(cantonal(21_500));
    }
  });

  it('not in a couple without being married, and says it needs the answer', () => {
    const couple = computeReturn(alone(32_000, { living: 'partner' }));
    expect(line(couple, '2600b')).toBe(0);
    expect(couple.icc!.taxableIncome.amount).toBe(chf(30_000));
    const r = computeReturn(without(alone(32_000), 'living'));
    expect(r.icc).toBeNull();
    expect(r.unsupported).toEqual([NOTE.living]);
    // Above the table it changes nothing: no answer needed.
    expect(computeReturn(without(alone(90_000), 'living')).icc).not.toBeNull();
  });

  it('leaves the CHF 10 at least to the canton', () => {
    const r = computeReturn(alone(20_000));
    expect(r.icc!.taxableIncome.amount).toBe(0);
    expect(r.icc!.taxes.cantonalIncome.amount).toBe(chf(10));
    expect(r.icc!.taxes.communalIncome.amount).toBe(0);
  });
});

describe('a pensioner', () => {
  // AVS 28,000, pension fund 15,000: 43,000; insurance 5,000, at most 3,800: 39,200. Living alone,
  // wealth under 100,000: 2,000 off up to 40,000 (LF art. 32 al. 3 let. d): 37,200.
  const input: VsEngineInput = {
    taxYear: 2026,
    commune: SION,
    civilStatus: 'widowed',
    living: 'alone',
    people: [
      { id: 'p1', pensionAvs: amt(28_000), pensionOccupational: amt(15_000), referenceAge: true },
    ],
    household: { healthPremiums: amt(5_000) },
  };

  it('who lives alone has the deduction of let. d', () => {
    const r = computeReturn(input);
    expect([line(r, '600'), line(r, '610')]).toEqual([28_000, 15_000]);
    expect(line(r, '2600d')).toBe(-2_000);
    expect(r.icc!.taxableIncome.amount).toBe(chf(37_200));
    expect(r.unverifiedRules).toContainEqual(NOTE.pensionerAlone);
  });

  it('not with others, not with an AI pension, not with 100,000 of taxable wealth', () => {
    expect(line(computeReturn({ ...input, living: 'others' }), '2600d')).toBe(0);
    const [p] = input.people;
    const ai = { ...input, people: [{ ...p!, referenceAge: false }] };
    expect(line(computeReturn(ai), '2600d')).toBe(0);
    // 145,000 less 45,000 = 100,000.
    const rich = { ...input, movable: [{ owner: 'p1' as const, value: amt(145_000) }] };
    expect(computeReturn(rich).icc!.wealth.taxableWealth.amount).toBe(chf(100_000));
    expect(line(computeReturn(rich), '2600d')).toBe(0);
  });

  it('asks whether the reference age is reached', () => {
    const r = computeReturn({ ...input, people: [without(input.people[0]!, 'referenceAge')] });
    expect(r.icc).toBeNull();
    expect(r.unsupported).toEqual([NOTE.referenceAge]);
  });

  it('who goes on working takes off at most 7,000 of the net earnings (2566)', () => {
    // A salary of 6,000 less 2,000 of costs: 4,000 net. Of 20,000: 18,000, at most 7,000.
    const with_ = (gross: number) =>
      computeReturn({
        ...input,
        people: [{ ...input.people[0]!, employments: [{ gross: amt(gross) }] }],
      });
    expect(line(with_(6_000), '2566')).toBe(-4_000);
    expect(line(with_(20_000), '2566')).toBe(-7_000);
  });
});

describe('parents taxed apart', () => {
  const parent = (more: Partial<VsEngineInput>): VsEngineInput =>
    alone(80_000, {
      civilStatus: 'divorced',
      children: [{ custody: 'shared', band: 'from6', under14: true }],
      ...more,
    });

  it('share the child half and half without child support: deduction, CHF 300 and the cut', () => {
    // Net 80,000 - 2,400 = 77,600; child 8,940 / 2 = 4,470: 73,130. The cut: 17.5 %, at most 2,450.
    const r = computeReturn(parent({ childSupport: 'none', ifdParentalScale: true }));
    expect(line(r, '2510')).toBe(-4_470);
    expect(r.icc!.taxableIncome.amount).toBe(chf(73_130));
    const c = cantonal(73_100);
    const cut = Math.round((c * 0.175) / 5) * 5;
    expect(r.icc!.taxes.cantonalIncome.amount).toBe(c - cut - chf(150));
    expect(r.unverifiedRules).toContainEqual(NOTE.sharedOpen);
  });

  it('the one who receives child support counts the child in full, the other not at all', () => {
    const gets = computeReturn(
      parent({ childSupport: 'receives', household: { childSupportReceived: amt(9_600) } }),
    );
    expect(line(gets, '1420')).toBe(9_600);
    expect(line(gets, '2510')).toBe(-8_940);
    const pays = computeReturn(
      parent({
        childSupport: 'pays',
        children: [{ custody: 'shared', band: 'from6', livesWithYou: false }],
        household: { childSupportPaid: amt(9_600) },
      }),
    );
    expect(line(pays, '2531')).toBe(-9_600);
    expect(line(pays, '2510')).toBe(0);
    expect(pays.icc!.taxes.cantonalIncome.amount).toBe(cantonal(68_000));
  });

  it('a parent living with a new partner has no cut, and half the wealth deduction', () => {
    const own = { children: [{ custody: 'full' as const, band: 'from6' as const }] };
    const wealth = { movable: [{ owner: 'p1' as const, value: amt(100_000) }] };
    const a = computeReturn(parent({ ...own, ...wealth, living: 'alone' }));
    const b = computeReturn(parent({ ...own, ...wealth, living: 'partner' }));
    expect(line(a, '3900')).toBe(-90_000);
    expect(line(b, '3900')).toBe(-45_000);
    const c = b.icc!.taxes;
    expect(c.cantonalIncome.amount).toBe(c.cantonalBase.amount - chf(300));
    expect(a.icc!.taxes.cantonalIncome.amount).toBeLessThan(c.cantonalIncome.amount);
  });

  it('is not computed without each child’s age, or who pays child support', () => {
    const noAge = computeReturn(parent({ children: [{ custody: 'full' }] }));
    expect(noAge.unsupported).toEqual([NOTE.childBand]);
    expect(computeReturn(parent({})).unsupported).toEqual([NOTE.childSupport]);
  });
});

describe('a side job and unemployment', () => {
  it('takes the flat costs of the side job off on its own line: 20 %, 800 to 2,400', () => {
    const r = computeReturn({
      ...alone(0),
      people: [
        {
          id: 'p1',
          employments: [{ gross: amt(60_000) }, { gross: amt(6_000), side: true }],
          unemploymentBenefits: amt(5_000),
          replacementIncome: amt(1_000),
        },
      ],
    });
    expect([line(r, '310'), line(r, '420'), line(r, '320'), line(r, '720')]).toEqual([
      60_000, 4_800, 5_000, 1_000,
    ]);
  });
});

describe('the way to work by car', () => {
  const drive = (kmOneWay: number, days = 220) =>
    computeReturn({
      ...alone(120_000),
      people: [
        {
          id: 'p1',
          employments: [{ gross: amt(120_000) }],
          commuteMode: { by: 'car', transitUsable: false, kmOneWay, days },
        },
      ],
    });
  it('at the rate of the year’s mileage (vs-2025-guide-declaration p. 27)', () => {
    // 34 km x 2 x 220 = 14,960 km x 0.75 = 11,220; 35 km: 15,400 km x 0.65 = 10,010.
    expect(line(drive(34), '1910.1')).toBe(-11_220);
    const over = drive(35);
    expect(line(over, '1910.1')).toBe(-10_010);
    expect(over.unverifiedRules).toContainEqual(NOTE.carBands);
    // At most 220 days.
    expect(line(drive(34, 250), '1910.1')).toBe(-11_220);
  });
  it('has no rate above 40,000 km a year', () => {
    expect(drive(100).unsupported).toEqual([NOTE.farDrive]);
  });
});

describe('a large wealth next to a small income (RS 642.300 art. 2)', () => {
  it('gives no tax where the limit on the wealth tax could apply', () => {
    const r = computeReturn(
      alone(40_000, { movable: [{ owner: 'p1', value: amt(6_000_000), income: amt(1_000) }] }),
    );
    expect(r.icc).toBeNull();
    expect(r.ifd).toBeNull();
    expect(r.unsupported).toEqual([NOTE.wealthLimit]);
  });
});
