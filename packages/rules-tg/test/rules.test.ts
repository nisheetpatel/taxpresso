// The Thurgau deduction rules in the engine, one by one, as the law, the ordinances and the tax
// office's practice state them, and the cases left open (fail closed). Synthetic only.
import { describe, expect, it } from 'vitest';
import {
  computeReturn,
  donations,
  isMinor,
  NOTE,
  otherFlat,
  tgParamsFor,
  type ChildBand,
  type TgEngineInput,
  type TgTaxResult,
} from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
const find = (r: TgTaxResult, code: string) =>
  r.icc?.items.filter((i) => i.code === code).reduce((s, i) => s + i.amount, 0);
const A = tgParamsFor(2026).amounts;

type P1 = TgEngineInput['people'][number];
const employee = (over: Partial<P1> = {}): P1 => ({
  id: 'p1',
  employments: [{ gross: amt(80_000), socialContributions: amt(5_120), pensionFund: amt(4_000) }],
  ...over,
});
const single = (over: Partial<TgEngineInput> = {}): TgEngineInput => ({
  taxYear: 2026,
  communeBfs: 4566,
  civilStatus: 'single',
  people: [employee()],
  ...over,
});

describe('professional costs (BKV)', () => {
  it('other costs: 3 % of the net salary, 2,000 to 4,000, never more than the salary', () => {
    const p = A.otherFlat.value;
    expect(otherFlat(chf(1_500), p)).toBe(chf(1_500));
    expect(otherFlat(chf(50_000), p)).toBe(chf(2_000));
    expect(otherFlat(chf(100_000), p)).toBe(chf(3_000));
    expect(otherFlat(chf(200_000), p)).toBe(chf(4_000));
    expect(otherFlat(0, p)).toBe(0);
  });

  it('the actual costs replace the flat amount when higher (StG § 29 Abs. 2)', () => {
    const on = (cost: number) =>
      computeReturn(single({ people: [employee({ otherProfessionalCosts: amt(cost) })] }));
    // 3 % of 70,880 = 2,126.40, 2,126.
    expect([
      find(on(3_100), 'berufskosten-effektiv-p1'),
      find(on(3_100), 'berufskosten-p1'),
    ]).toEqual([chf(-3_100), 0]);
    expect(find(on(900), 'berufskosten-p1')).toBe(chf(-2_126));
  });

  it('travel: at most 6,000; a motorbike at 0.40; a bike 700; nothing with transport provided', () => {
    const by = (over: Partial<P1>) =>
      find(computeReturn(single({ people: [employee(over)] })), 'fahrkosten-p1');
    expect(by({ commuteMode: { by: 'car', transitUsable: false, kmOneWay: 40, days: 220 } })).toBe(
      chf(-6_000),
    );
    expect(
      by({ commuteMode: { by: 'motorbike', transitUsable: false, kmOneWay: 10, days: 200 } }),
    ).toBe(chf(-1_600));
    expect(by({ commuteMode: { by: 'bike' } })).toBe(chf(-700));
    expect(by({ commuteMode: { by: 'car', transitUsable: true }, commuteCost: amt(1_300) })).toBe(
      chf(-1_300),
    );
    expect(
      by({
        employments: [{ gross: amt(80_000), freeTransport: true }],
        commuteMode: { by: 'car', transitUsable: false, kmOneWay: 40, days: 220 },
      }),
    ).toBe(0);
  });

  it('a side job alone is the main job; next to one, its flat share', () => {
    const alone = computeReturn(
      single({ people: [{ id: 'p1', employments: [{ gross: amt(6_000), side: true }] }] }),
    );
    expect([find(alone, 'lohn-p1'), find(alone, 'nebenerwerb-p1')]).toEqual([chf(6_000), 0]);
    expect(find(alone, 'berufskosten-p1')).toBe(chf(-2_000));
    expect(alone.assumptions).toContainEqual(NOTE.sideOnly);
    const next = computeReturn(
      single({
        people: [
          employee({ employments: [{ gross: amt(80_000) }, { gross: amt(6_000), side: true }] }),
        ],
      }),
    );
    expect(find(next, 'nebenerwerb-p1')).toBe(chf(6_000));
    expect(find(next, 'nebenkosten-p1')).toBe(chf(-1_200));
  });
});

describe('the other deductions', () => {
  it('pillar 3a: the federal limits, and a catch-up of at most the small maximum', () => {
    const r = computeReturn(
      single({ people: [employee({ pillar3a: amt(9_000), pillar3aCatchUp: amt(9_000) })] }),
    );
    expect(find(r, 'saeule3a-p1')).toBe(chf(-7_258 - 7_258));
    expect(r.notCounted).toContainEqual(NOTE.catchUpCap);
  });

  it('training: at most 13,000 a person', () => {
    const r = computeReturn(single({ people: [employee({ trainingCosts: amt(20_000) })] }));
    expect(find(r, 'weiterbildung-p1')).toBe(chf(-13_000));
  });

  it('donations: nothing up to 200, all above it, at most 8,000 or 20 % of the net income', () => {
    const p = A.donations.value;
    expect(donations(chf(200), chf(50_000), p).deduction).toBe(0);
    expect(donations(chf(201), chf(50_000), p).deduction).toBe(chf(201));
    expect(donations(chf(9_000), chf(30_000), p).deduction).toBe(chf(8_000));
    expect(donations(chf(20_000), chf(80_000), p).deduction).toBe(chf(16_000));
  });

  it('illness costs under 5 % of the net income and donations under 200: nothing, said', () => {
    const r = computeReturn(single({ household: { medicalCosts: amt(100), donations: amt(99) } }));
    expect([find(r, 'krankheit'), find(r, 'zuwendungen')]).toEqual([0, 0]);
    expect(r.notCounted).toEqual(
      expect.arrayContaining([NOTE.medicalThreshold, NOTE.donationsMinimum]),
    );
  });

  it('debt interest: at most the income from wealth plus 50,000 (§ 34 Abs. 1 Ziff. 3)', () => {
    const r = computeReturn(
      single({
        household: { debtInterest: amt(70_000) },
        movable: [{ owner: 'p1', income: amt(4_000), value: amt(1_000) }],
      }),
    );
    expect(find(r, 'schuldzinsen')).toBe(chf(-54_000));
  });

  it('political parties: at most 10,000, one amount for a couple too', () => {
    const r = computeReturn(
      single({
        civilStatus: 'married',
        people: [employee(), { id: 'p2' }],
        household: { politicalParty: amt(12_000) },
      }),
    );
    expect(find(r, 'parteien')).toBe(chf(-10_000));
  });

  it('childcare: at most the lower earned income less its costs, and only while both work', () => {
    const couple = (p2: P1): TgEngineInput => ({
      ...single({ civilStatus: 'married', people: [employee(), p2] }),
      children: [{ custody: 'full', band: 'under16', under14: true, childcare: amt(12_000) }],
    });
    // 5,000 less 2,000 of flat costs: 3,000, under 75 % of 12,000.
    const low = computeReturn(couple({ id: 'p2', employments: [{ gross: amt(5_000) }] }));
    expect(find(low, 'drittbetreuung')).toBe(chf(-3_000));
    expect(low.notCounted).toContainEqual(NOTE.childcareIncome);
    const home = computeReturn(couple({ id: 'p2' }));
    expect(find(home, 'drittbetreuung')).toBe(0);
    expect(home.notCounted).toContainEqual(NOTE.childcareWork);
  });
});

describe('children', () => {
  it('each band’s deduction, and who is a minor for the wealth deduction and the tax credit', () => {
    const on = (band: ChildBand) => {
      const r = computeReturn(single({ children: [{ custody: 'full', band, under14: false }] }));
      return [find(r, 'kinderabzug'), r.icc?.taxes.childCredit?.amount ?? 0, isMinor(band)];
    };
    expect(on('under16')).toEqual([chf(-7_400), chf(-100), true]);
    expect(on('minor')).toEqual([chf(-7_400), chf(-100), true]);
    expect(on('minor_training')).toEqual([chf(-8_500), chf(-100), true]);
    expect(on('training')).toEqual([chf(-8_500), 0, false]);
    expect(on('training_20')).toEqual([chf(-10_600), 0, false]);
    expect(on('adult_26')).toEqual([chf(-7_400), 0, false]);
  });

  it('without the band, not computed; a couple with shared custody neither', () => {
    expect(computeReturn(single({ children: [{ custody: 'full' }] })).unsupported).toEqual([
      NOTE.childBand,
    ]);
    const r = computeReturn({
      ...single({ civilStatus: 'married', people: [employee(), { id: 'p2' }] }),
      children: [{ custody: 'shared', band: 'under16' }],
    });
    expect([r.icc, r.unsupported]).toEqual([null, [NOTE.marriedShared]]);
  });
});

describe('small taxes and bad input', () => {
  it('a simple tax under 30 is not collected, the church’s neither (StV § 48 Abs. 1)', () => {
    // AHV 15,000 less insurance 1,300: 13,700, whose tax is exactly 30.00 (annex p. 1): collected.
    const on = (premiums: number, wealth = 0) =>
      computeReturn(
        single({
          church: { p1: 'reformed' },
          people: [{ id: 'p1', pensionAvs: amt(15_000), old: false }],
          household: { healthPremiums: amt(premiums) },
          ...(wealth ? { movable: [{ owner: 'p1' as const, value: amt(wealth) }] } : {}),
        }),
      ).icc!.taxes;
    expect(on(1_300).total.amount).toBe(chf(32.7 + 42.6 + 4.8));
    const small = on(1_400);
    expect(small.simpleIncome.amount).toBe(chf(28));
    expect([small.total.amount, small.church]).toEqual([0, null]);
    expect(small.cantonalIncome.how.en).toMatch(/isn’t collected/);
    expect(small.cantonalIncome.sources.join(' ')).toContain('§ 48 Abs. 1');
    // The tax on wealth counts with it: 28 + 2.20.
    expect(on(1_400, 102_000).total.amount).toBeGreaterThan(0);
  });

  it('refuses a p2 for a single person, and an unknown commune', () => {
    expect(() => computeReturn(single({ people: [employee(), { id: 'p2' }] }))).toThrow(/spouse/);
    expect(() => computeReturn(single({ communeBfs: 261 }))).toThrow(/Unknown Thurgau commune/);
  });
});
