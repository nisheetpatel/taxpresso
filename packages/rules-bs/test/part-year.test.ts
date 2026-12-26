// A year of arrival from abroad or of departure abroad in Basel-Stadt (src/part-year.ts). The
// canton's documents give no worked example: the figures are worked out by hand from the law (StG
// § 35, 40, 49 and 53) and the guide (bs-2026-guide-wegleitung-b). Synthetic people only.
import type { HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { NOTE, rules, type BaselCantonal } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
const compute = (input: HouseholdInput<BaselCantonal>) => rules.computeReturn(input);

/** One person alone in Riehen, arriving from abroad on 1 July: 180 of 360 days. */
const alone: HouseholdInput<BaselCantonal> = {
  taxYear: 2026,
  commune: 'Riehen',
  civilStatus: 'single',
  people: [
    {
      id: 'p1',
      employments: [{ gross: amt(160_000) }],
      commuteMode: { by: 'public_transport' },
      commuteCost: amt(400),
    },
  ],
  movable: [{ owner: 'p1', value: amt(90_000), income: amt(700) }],
  cantonal: { workRate: { p1: 100 }, referenceAge: { p1: false }, church: false },
  period: { kind: 'arrival', date: '2026-07-01' },
};

describe('arriving alone on 1 July', () => {
  const r = compute(alone);

  it('income at the rate of a full year’s', () => {
    expect(r.unsupported).toEqual([]);
    // The period: 160,700 - 4,200 / 2 (flat costs) - 4,200 / 2 (insurance) - 19,500 / 2 = 146,750.
    expect(r.icc!.taxableIncome.amount).toBe(chf(146_750));
    // The year: 320,700 - 4,200 - 4,200 - 19,500 = 292,800.
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(292_800));
    // Tariff A: 212,500 x 21 % + 80,300 x 27.25 % = 66,506.75, 22.7141 % of 292,800.
    // 146,700 x 22.7141 % = 33,321.58, to 5 centimes 33,321.60.
    expect(r.icc!.taxes.incomeTariffTax.amount).toBe(chf(33_321.6));
    expect(r.icc!.taxes.incomeTariffTax.how.en).toContain('22.7141 %');
    // Riehen: half to the canton, 40 % to the commune (13,328.64).
    expect(r.icc!.taxes.cantonalIncome.amount).toBe(chf(16_660.8));
    expect(r.icc!.taxes.communalIncome.amount).toBe(chf(13_328.65));
  });

  it('wealth on 31 December, its tax for the days', () => {
    // 700 x 345 is above the market value already: 90,000 - 75,000 at 4.5 per mille = 67.50 a year.
    expect(r.icc!.taxes.wealthTariffTax.amount).toBe(chf(33.75));
  });

  it('a year from 1 January is a full year', () => {
    const whole = { ...alone };
    delete whole.period;
    expect(compute({ ...whole, period: { kind: 'arrival', date: '2026-01-01' } })).toEqual(
      compute(whole),
    );
  });
});

it('a family leaving on 30 June: every yearly amount in proportion', () => {
  const r = compute({
    taxYear: 2026,
    commune: 'Basel',
    civilStatus: 'married',
    children: [{ custody: 'full', livesWithYou: true, under14: true }],
    people: [
      {
        id: 'p1',
        employments: [{ gross: amt(50_000) }],
        commuteMode: { by: 'car', transitUsable: false, kmOneWay: 15, days: 120 },
        mealDays: 115,
      },
      { id: 'p2', employments: [{ gross: amt(20_000) }], commuteMode: { by: 'walk' } },
    ],
    movable: [{ owner: 'p1', value: amt(120_000), income: amt(300) }],
    cantonal: {
      workRate: { p1: 100, p2: 50 },
      childrenMinor: [true],
      childcare: [amt(8_000)],
      church: false,
    },
    period: { kind: 'departure', date: '2026-06-30' },
  });
  expect(r.unsupported).toEqual([]);
  const amount = (code: string) => r.icc!.items.find((i) => i.code === code)?.amount;
  // 15 km x 2 x 110 days x 0.70 = 2,310, at most 3,200 / 2; lunch 110 x 15 = 1,650, at most 1,600.
  expect(amount('519')).toBe(chf(-3_200));
  // The flat 4,200 / 2, at a work rate of 50 %.
  expect(amount('539')).toBe(chf(-1_050));
  expect(amount('660')).toBe(chf(-550));
  expect(amount('630')).toBe(chf(-4_200));
  // Under 26,000 / 2.
  expect(amount('670')).toBe(chf(-8_000));
  expect(amount('750')).toBe(chf(-4_500));
  expect(amount('760')).toBe(chf(-19_000));
  // 70,300 - 17,000 - 23,500 = 29,800; the year 140,300 - 34,000 - 47,000 = 59,300, at 21 %.
  expect(r.icc!.taxableIncome.amount).toBe(chf(29_800));
  expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(59_300));
  expect(r.icc!.taxes.total.amount).toBe(chf(6_258));
});

describe('no tax where the documents need what isn’t asked, or don’t settle it', () => {
  const refused = (input: Partial<HouseholdInput<BaselCantonal>>) => {
    const r = compute({ ...alone, ...input });
    expect(r).toMatchObject({ icc: null, ifd: null, total: null });
    return r.unsupported;
  };
  const savings = (value: number, income: number) => ({
    movable: [{ owner: 'p1', value: amt(value), income: amt(income) }] as const,
  });

  it('the yield value of the accounts, when it can change the wealth tax (StV § 49)', () => {
    // 200,000 against 100 x 345: the income of a whole year decides the mean.
    expect(refused(savings(200_000, 100))).toEqual([NOTE.partYearYield]);
    // On leaving, the previous year's income counts.
    const leaving = { period: { kind: 'departure', date: '2026-06-30' } } as const;
    expect(refused({ ...savings(200_000, 5_000), ...leaving })).toEqual([NOTE.partYearYield]);
    // Under the tax-free amount at the market value, it changes nothing.
    const r = compute({ ...alone, ...savings(75_900, 0), ...leaving });
    expect(r.icc!.taxes.wealthTariffTax.amount).toBe(0);
  });

  it('a low income, of the period but not of the year (StG § 51)', () => {
    // December: 10,000 - 350 - 350 - 1,625, under 14,000; the year is far above.
    const december = {
      ...savings(100_000, 400),
      people: [{ ...alone.people[0]!, employments: [{ gross: amt(10_000) }] }],
      period: { kind: 'arrival', date: '2026-12-01' },
    } as const;
    expect(refused(december)).toEqual([NOTE.partYearLowIncome]);
  });

  it('benefits replacing a salary', () => {
    expect(refused({ people: [{ id: 'p1', unemploymentBenefits: amt(20_000) }] })).toHaveLength(1);
  });
});
