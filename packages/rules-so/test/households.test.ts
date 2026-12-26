// Invented Solothurn households, their figures worked out by hand from the law (docs/sources/so): the
// totals to the taxable income and wealth and each tax, then the rules only Solothurn has, one by one.
import { describe, expect, it } from 'vitest';
import { computeReturn, NOTE, type SoEngineInput, type SoTaxResult } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const v = (francs: number) => ({ value: chf(francs) });
const SOLOTHURN = 2601;

const amount = (r: SoTaxResult, code: string, person?: string) => {
  const all = [...r.icc!.items, ...r.icc!.wealth.items].filter(
    (i) => i.code === code && (!person || i.person === person),
  );
  return all.length ? all.reduce((s, i) => s + i.amount, 0) / 100 : undefined;
};
const says = (list: readonly { en: string }[], note: { en: string }) =>
  list.some((x) => x.en === note.en);

const single = (over: Partial<SoEngineInput> = {}): SoEngineInput => ({
  taxYear: 2026,
  commune: SOLOTHURN,
  civilStatus: 'single',
  people: [{ id: 'p1', employments: [{ gross: v(80_000) }] }],
  ...over,
});

const couple: SoEngineInput = {
  taxYear: 2026,
  commune: SOLOTHURN,
  civilStatus: 'married',
  people: [
    {
      id: 'p1',
      employments: [
        { gross: v(110_000), socialContributions: v(7_040), pensionFund: v(7_700) },
        { gross: v(6_000), side: true },
      ],
      commuteMode: { by: 'public_transport' },
      commuteCost: v(1_100),
      mealDays: 200,
      pillar3a: v(7_258),
      trainingCosts: v(2_000),
    },
    {
      id: 'p2',
      employments: [{ gross: v(50_000), socialContributions: v(3_200) }],
      commuteMode: { by: 'car', transitUsable: false, kmOneWay: 20, days: 200 },
      hasPensionFund: false,
    },
  ],
  children: [
    { custody: 'full', age: 'under14', childcare: v(12_000) },
    { custody: 'full', age: 'under18' },
  ],
  church: { p1: 'catholic', p2: 'none', children: ['catholic', undefined] },
  household: {
    healthPremiums: v(12_600),
    medicalCosts: v(9_000),
    donations: v(2_000),
    bankFees: v(200),
    politicalParty: v(300),
    debtInterest: v(1_000),
    cash: v(2_000),
    debts: v(20_000),
  },
  movable: [{ owner: 'household', value: v(300_000), income: v(3_000) }],
};

describe('a couple with two children in the city of Solothurn', () => {
  const r = computeReturn(couple);
  it('counts every line as the law says', () => {
    const line = (code: string, person?: string) => amount(r, code, person);
    expect(line('lohn', 'p1')).toBe(95_260);
    expect(line('fahrkosten', 'p2')).toBe(-6_000); // 20 km x 2 x 200 x 0.75
    expect(line('verpflegung')).toBe(-3_000);
    expect(line('berufskosten', 'p1')).toBe(-2_858); // 3 % of 95,260
    expect(line('berufskosten', 'p2')).toBe(-2_000); // the least amount
    expect(line('nebenerwerb-kosten')).toBe(-1_200); // 20 % of the gross 6,000
    expect(line('zweitverdienst')).toBe(-1_000);
    expect(line('kinderbetreuung')).toBe(-12_000);
    expect(line('versicherung')).toBe(-6_600); // 5,200 + 2 x 700
    expect(line('krankheit')).toBe(-3_773); // 9,000 less 5 % of 104,544
    expect(line('kinderabzug')).toBe(-18_600);
    expect(line('freibetrag')).toBe(-100_000);
    expect(line('freibetrag-kinder')).toBe(-40_000);
  });

  it('comes to the taxes worked out by hand', () => {
    const { icc } = r;
    expect(icc!.netIncome.amount).toBe(chf(98_771));
    expect(icc!.taxableIncome.amount).toBe(chf(80_171));
    expect(icc!.wealth.taxableWealth.amount).toBe(chf(142_000));
    const t = icc!.taxes;
    // 80,171 / 1.9 = 42,195.26: 2,111.50 + 10 % of 1,995.26, times 1.9.
    expect(t.simpleIncome.amount).toBe(chf(4_390.95));
    expect(t.simpleWealth.amount).toBe(chf(140)); // 37.50 + 50 + 42,000 x 1.25 per mille
    expect(t.cantonal.amount).toBe(chf(4_712.2)); // 104 %
    expect(t.communal.amount).toBe(chf(5_074.65)); // 112 %
    expect(t.church!.amount).toBe(chf(634.35)); // 21 %, two thirds
    expect(t.personal.amount).toBe(chf(120)); // 2 x (30 + 20) and 20 of the parish
    expect(t.total.amount).toBe(chf(10_541.2));
    expect(r.total).toBe(t.total.amount + r.ifd!.tax.amount);
    expect(r.unsupported).toEqual([]);
  });
});

describe('costs of work (StVO 13)', () => {
  const travel = (p: object) =>
    amount(
      computeReturn(single({ people: [{ id: 'p1', employments: [{ gross: v(80_000) }], ...p }] })),
      'fahrkosten',
    );
  it('travel: at most 7,200; the bicycle 700; a motorbike 0.40 a km; nothing under 1 km', () => {
    const car = (by: string, kmOneWay: number) => ({
      commuteMode: { by, transitUsable: false, kmOneWay, days: 220 },
    });
    expect(travel(car('car', 30))).toBe(-7_200); // 13,200 km, 9,900
    expect(travel(car('motorbike', 10))).toBe(-1_760);
    expect(travel(car('car', 0.5))).toBeUndefined();
    expect(travel({ commuteMode: { by: 'bike' } })).toBe(-700);
  });

  it('a side job: 800 at least, 2,400 at most, never more than what it pays', () => {
    const side = (gross: number) =>
      amount(
        computeReturn(
          single({
            people: [
              {
                id: 'p1',
                employments: [{ gross: v(80_000) }, { gross: v(gross), side: true }],
              },
            ],
          }),
        ),
        'nebenerwerb-kosten',
      );
    expect(side(500)).toBe(-500);
    expect(side(3_000)).toBe(-800);
    expect(side(20_000)).toBe(-2_400);
  });
});

describe('insurance premiums (StG § 41 Abs. 2 and 3)', () => {
  const premiums = (over: Partial<SoEngineInput>) =>
    amount(
      computeReturn(single({ household: { healthPremiums: v(9_000) }, ...over })),
      'versicherung',
    );
  it('2,600 for one person, half as much again without a pension fund and pillar 3a', () => {
    const person = (p: object): Partial<SoEngineInput> => ({
      people: [{ id: 'p1', employments: [{ gross: v(80_000), pensionFund: v(4_000) }], ...p }],
    });
    expect(premiums(person({}))).toBe(-2_600);
    expect(premiums({})).toBe(-3_900);
  });
  it('what was paid, less the subsidy, when that is less', () => {
    expect(premiums({ household: { healthPremiums: v(3_000), healthSubsidy: v(1_000) } })).toBe(
      -2_000,
    );
  });
});

describe('children of parents taxed apart', () => {
  const parent = (over: Partial<SoEngineInput>) =>
    computeReturn(
      single({
        civilStatus: 'divorced',
        children: [{ custody: 'shared', age: 'under14' }],
        ...over,
      }),
    );
  it('sole custody: the whole deduction and the divisor 1.9', () => {
    const r = parent({ children: [{ custody: 'full', age: 'under14' }] });
    expect(amount(r, 'kinderabzug')).toBe(-9_300);
    expect(r.icc!.divisor).toBe(19);
    expect(amount(r, 'freibetrag')).toBe(-100_000);
  });
  it('who receives child support has the whole deduction, who pays it none', () => {
    const gets = parent({ childSupport: 'receives' });
    expect(amount(gets, 'kinderabzug')).toBe(-9_300);
    expect(gets.icc!.divisor).toBe(19);
    const pays = parent({ childSupport: 'pays' });
    expect(amount(pays, 'kinderabzug')).toBeUndefined();
    expect(pays.icc!.divisor).toBe(10);
    expect(amount(pays, 'freibetrag')).toBe(-60_000);
  });
  it('no child support: half each, 1.9 only for the one who mainly bears the upkeep', () => {
    const main = parent({ childSupport: 'none', mainUpkeep: true, ifdParentalScale: true });
    expect(amount(main, 'kinderabzug')).toBe(-4_650);
    expect(amount(main, 'freibetrag-kinder')).toBe(-10_000);
    expect(main.icc!.divisor).toBe(19);
    const other = parent({ childSupport: 'none', mainUpkeep: false, ifdParentalScale: false });
    expect(amount(other, 'kinderabzug')).toBe(-4_650);
    expect(other.icc!.divisor).toBe(10);
  });
  it('a child of age: the parent who mainly bears its upkeep', () => {
    const adult = (mainUpkeep: boolean) =>
      parent({
        children: [{ custody: 'shared', age: 'adult' }],
        childSupport: 'none',
        mainUpkeep,
        ifdParentalScale: mainUpkeep,
      });
    expect(amount(adult(true), 'kinderabzug')).toBe(-9_300);
    expect(amount(adult(false), 'kinderabzug')).toBeUndefined();
  });
  it('computes nothing while what decides it is open', () => {
    for (const [over, note] of [
      [{}, NOTE.childSupport],
      [{ childSupport: 'none', ifdParentalScale: true }, NOTE.mainUpkeep],
      [
        { children: [{ custody: 'shared' }], childSupport: 'none', mainUpkeep: true },
        NOTE.childAge,
      ],
    ] as [Partial<SoEngineInput>, { en: string }][]) {
      const r = parent(over);
      expect(r.icc).toBeNull();
      expect(says(r.unsupported, note)).toBe(true);
    }
    const r = computeReturn({ ...couple, children: [{ custody: 'shared', age: 'under14' }] });
    expect(says(r.unsupported, NOTE.coupleShared)).toBe(true);
  });
});

describe('widowed (StG § 44 Abs. 2 Bst. c)', () => {
  it('keeps the divisor 1.9 for the two years after', () => {
    const w = (recentlyWidowed: boolean) =>
      computeReturn(single({ civilStatus: 'widowed', recentlyWidowed })).icc!.divisor;
    expect(w(true)).toBe(19);
    expect(w(false)).toBe(10);
  });
});

describe('pensioners with a low income (§ 43 Abs. 1 Bst. f, § 71 Abs. 2)', () => {
  it('says so while the kind of a small pension isn’t known', () => {
    const said = (pension: number) =>
      computeReturn(single({ people: [{ id: 'p1', pensionOther: v(pension) }] })).notCounted.some(
        (n) => /With an AHV or IV pension/.test(n.en),
      );
    expect(said(27_000)).toBe(true);
    expect(said(40_000)).toBe(false);
  });

  const pensioner = (pension: number, wealth: number) =>
    computeReturn(
      single({
        people: [{ id: 'p1', pensionAvs: v(pension) }],
        household: { cash: v(wealth) },
      }),
    );
  it('one franc for each franc under 30,000, at most 5,200', () => {
    expect(amount(pensioner(27_000, 0), 'rentnerabzug')).toBe(-3_000);
    expect(amount(pensioner(20_000, 0), 'rentnerabzug')).toBe(-5_200);
    expect(amount(pensioner(30_000, 0), 'rentnerabzug')).toBeUndefined();
  });
  it('the wealth deduction twice, up to a net wealth of 200,000', () => {
    expect(amount(pensioner(27_000, 200_000), 'freibetrag')).toBe(-120_000);
    expect(amount(pensioner(27_000, 200_001), 'freibetrag')).toBe(-60_000);
    expect(amount(pensioner(30_000, 100_000), 'freibetrag')).toBe(-60_000);
  });
  it('the limit of 38,200 for a couple, one deduction', () => {
    const r = computeReturn({
      taxYear: 2026,
      commune: SOLOTHURN,
      civilStatus: 'married',
      people: [
        { id: 'p1', pensionAvs: v(18_000) },
        { id: 'p2', pensionAvs: v(17_000) },
      ],
    });
    expect(amount(r, 'rentnerabzug')).toBe(-3_200);
  });
});

describe('medical costs and donations', () => {
  it('donations from 100, at most a fifth of the income left', () => {
    const gift = (n: number) =>
      amount(computeReturn(single({ household: { donations: v(n) } })), 'spenden');
    expect(gift(99)).toBeUndefined();
    expect(gift(100)).toBe(-100);
    expect(gift(50_000)).toBe(-15_520); // 20 % of 80,000 - 2,400
  });
  it('medical costs under 5 % count for nothing, and the result says so', () => {
    const r = computeReturn(single({ household: { medicalCosts: v(3_000) } }));
    expect(amount(r, 'krankheit')).toBeUndefined();
    expect(says(r.notCounted, NOTE.medicalBelow)).toBe(true);
  });
});

describe('childcare (§ 41 Abs. 1 Bst. d)', () => {
  const care = (over: Partial<SoEngineInput>) =>
    amount(computeReturn(single({ civilStatus: 'divorced', ...over })), 'kinderbetreuung');
  it('at most 25,800 for each child under 14, for a parent who works', () => {
    expect(care({ children: [{ custody: 'full', age: 'under14', childcare: v(30_000) }] })).toBe(
      -25_800,
    );
    expect(
      care({ children: [{ custody: 'full', age: 'under16', childcare: v(5_000) }] }),
    ).toBeUndefined();
    expect(
      care({
        people: [{ id: 'p1', pensionAvs: v(30_000) }],
        children: [{ custody: 'full', age: 'under14', childcare: v(5_000) }],
      }),
    ).toBeUndefined();
  });
  it('an amount for the household above one child’s limit needs to be split', () => {
    const r = computeReturn(
      single({
        civilStatus: 'divorced',
        children: [
          { custody: 'full', age: 'under14' },
          { custody: 'full', age: 'under14' },
        ],
        household: { childcare: v(30_000) },
      }),
    );
    expect(says(r.unsupported, NOTE.childcareSplit)).toBe(true);
  });
});

describe('the church tax (§ 249)', () => {
  const church = (c: SoEngineInput['church'], over: Partial<SoEngineInput> = {}) =>
    computeReturn({ ...couple, ...(c ? { church: c } : {}), ...over });
  it('is counted only once every adult answered', () => {
    const unanswered = { ...couple };
    delete unanswered.church;
    expect(computeReturn(unanswered).icc!.taxes.church).toBeNull();
    expect(
      church({ p1: 'none', p2: 'none', children: ['none', 'none'] }).icc!.taxes.church,
    ).toBeNull();
  });
  it('asks the church of a child under 16, and its age only where it changes the shares', () => {
    expect(says(church({ p1: 'catholic', p2: 'none' }).unsupported, NOTE.childChurch)).toBe(true);
    const noAge = { children: [{ custody: 'full' as const }] };
    expect(
      says(
        church({ p1: 'catholic', p2: 'none', children: ['catholic'] }, noAge).unsupported,
        NOTE.childAge,
      ),
    ).toBe(true);
    const one = church({ p1: 'catholic', p2: 'catholic', children: ['catholic'] }, noAge);
    expect(one.unsupported).toEqual([]);
    expect(one.icc!.taxes.church).not.toBeNull();
  });
  it('says so where the calculator has no multiplier for a church', () => {
    const r = computeReturn(
      single({ commune: 2471, church: { p1: 'christ_catholic' } }), // Bättwil
    );
    expect(r.icc!.taxes.church?.amount ?? 0).toBe(0);
    expect(r.unverifiedRules.some((x) => /no multiplier/.test(x.en))).toBe(true);
  });
});
