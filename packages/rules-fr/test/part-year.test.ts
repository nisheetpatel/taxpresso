// A year of arrival from abroad or of departure abroad in Fribourg (src/part-year.ts). The canton's
// documents give no worked example: the figures are worked out by hand from the law (LICD art. 36
// al. 5, 63 and 67) and the canton's detailed tariff (fr-2026-bareme-revenu). Synthetic people only.
import type { HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type FribourgCantonal } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
const compute = (input: HouseholdInput<FribourgCantonal>) => rules.computeReturn(input);

describe('arriving alone on 1 July (180 of 360 days)', () => {
  const input: HouseholdInput<FribourgCantonal> = {
    taxYear: 2026,
    commune: 'Fribourg',
    civilStatus: 'single',
    people: [
      {
        id: 'p1',
        employments: [{ gross: amt(40_000) }],
        commuteMode: { by: 'public_transport' },
        commuteCost: amt(400),
      },
    ],
    movable: [{ owner: 'p1', value: amt(250_000), income: amt(1_000) }],
    cantonal: { church: { p1: 'none' } },
    period: { kind: 'arrival', date: '2026-07-01' },
  };
  const r = compute(input);

  it('income at the rate of a full year’s', () => {
    expect(r.unsupported).toEqual([]);
    // The period: 41,000 - 400 - 3 % (1,200) - 4,810 / 2 = 36,995, in whole hundreds 36,900.
    expect(r.icc!.taxableIncome.amount).toBe(chf(36_900));
    // The year: 80,000 + 1,000 - 800 - 2,400 - 4,810 = 72,990: 72,900, which the detailed tariff
    // taxes at 9.6866 %.
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(72_900));
    expect(r.icc!.rate).toBe(96_866);
    // 36,900 x 9.6866 % = 3,574.36, to 5 centimes 3,574.35; x 96 % = 3,431.38; x 80 % = 2,859.48.
    expect(r.icc!.taxes.incomeBase.amount).toBe(chf(3_574.35));
    expect(r.icc!.taxes.cantonalIncome.amount).toBe(chf(3_431.4));
    expect(r.icc!.taxes.communalIncome.amount).toBe(chf(2_859.5));
  });

  it('wealth on 31 December, its tax for the days', () => {
    // 25 + 55 + 180 + 125 = 385 a year (LICD art. 62): half of it.
    expect(r.icc!.taxes.wealthBase.amount).toBe(chf(192.5));
  });

  it('a year from 1 January is a full year', () => {
    const whole = { ...input };
    delete whole.period;
    expect(compute({ ...whole, period: { kind: 'arrival', date: '2026-01-01' } })).toEqual(
      compute(whole),
    );
  });
});

it('a family leaving on 30 June: what depends on the income is the year’s, in proportion', () => {
  const r = compute({
    taxYear: 2026,
    commune: 'Bulle',
    civilStatus: 'married',
    children: [{ custody: 'full', livesWithYou: true }],
    people: [
      {
        id: 'p1',
        employments: [{ gross: amt(30_000) }],
        commuteMode: { by: 'car', transitUsable: false, kmOneWay: 30, days: 110 },
      },
      { id: 'p2', employments: [{ gross: amt(10_000) }], mealDays: 100 },
    ],
    cantonal: {
      children: [{ age: 'child', under14: true }],
      childcare: [amt(7_000)],
      healthSubsidy: amt(500),
      church: { p1: 'none', p2: 'none' },
    },
    period: { kind: 'departure', date: '2026-06-30' },
  });
  const amount = (code: string) => r.icc!.items.find((i) => i.code === code)?.amount;
  // 6,600 km: half the year's bands, 5,000 km at 0.70 and 1,600 at 0.60.
  expect(amount('2.110')).toBe(chf(-4_460));
  // (2 x 4,810 + 1,140) / 2, less the subsidy.
  expect(amount('4.110')).toBe(chf(-4_880));
  // At most 12,000 / 2.
  expect(amount('4.380')).toBe(chf(-6_000));
  // The year's net income: 80,000 - 8,920 - 3,000 - 2,000 - 2,000 - 500 - 9,760 - 12,000 = 41,820,
  // under the limit: 8,600 for the child, half of it here.
  expect(amount('6.110')).toBe(chf(-4_300));
  // 41,820 - 8,600 = 33,220, 9 started thousands above 24,300: 5,100 - 1,800 = 3,300 (LICD art. 36
  // al. 2 let. b), half of it here.
  expect(amount('7.110')).toBe(chf(-1_650));
  // The year 29,920: the rate of 14,900, 1 % + 97 x 0.0259 % = 3.5123 %; 14,900 at it: 523.33.
  expect(r.icc!.taxableIncome.amount).toBe(chf(14_900));
  expect(r.icc!.rate).toBe(35_123);
  expect(r.icc!.taxes.incomeBase.amount).toBe(chf(523.35));
});

it('benefits replacing a salary: no document says they are converted, so no tax', () => {
  const r = compute({
    taxYear: 2026,
    commune: 'Fribourg',
    civilStatus: 'single',
    people: [{ id: 'p1', unemploymentBenefits: amt(20_000) }],
    cantonal: { church: { p1: 'none' } },
    period: { kind: 'arrival', date: '2026-07-01' },
  });
  expect(r.total).toBeNull();
  expect(r.unsupported.length).toBe(1);
});
