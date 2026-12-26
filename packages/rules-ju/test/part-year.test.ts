// A year of arrival from abroad or of departure abroad in Jura (src/part-year.ts): the guide's own
// example (ju-2025-guide-general p. 18: Mr Blanc arrives in Porrentruy on 1 May), with the scale of
// 2026, and a retired couple worked out by hand. Synthetic people only.
import type { HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type JuraCantonal } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
const compute = (input: HouseholdInput<JuraCantonal>) => rules.computeReturn(input);

describe('the guide’s example: arriving in Porrentruy on 1 May (8 months of 12)', () => {
  const input: HouseholdInput<JuraCantonal> = {
    taxYear: 2026,
    commune: 'Porrentruy',
    civilStatus: 'single',
    people: [
      {
        id: 'p1',
        // The guide gives a net salary: 8 x 5,000.
        employments: [{ gross: amt(40_000) }],
        hasPensionFund: true,
        commuteMode: { by: 'car', transitUsable: false, kmOneWay: 20, days: 150 },
        mealDays: 150,
      },
    ],
    household: { healthPremiums: amt(4_000) },
    cantonal: { workRate: { p1: 100 }, church: { p1: 'none' } },
    period: { kind: 'arrival', date: '2026-05-01' },
  };
  const r = compute(input);
  const amount = (code: string) => r.icc!.items.find((i) => i.code === code)?.amount;

  it('has the guide’s deductions for the eight months', () => {
    expect(r.unsupported).toEqual([]);
    expect(amount('100')).toBe(chf(40_000));
    // 1,333 + 3,900 + 2,133: general costs, travel (40 km x 0.65 x 150 days) and meals.
    expect(amount('500')).toBe(chf(-(1_333 + 3_900 + 2_133)));
    // 3,400 : 12 x 8 = 2,266.67, to the franc (the guide drops the cents: 2,266).
    expect(amount('525')).toBe(chf(-2_267));
    // 40,000 - 7,366 - 2,267 = 30,367, in whole hundreds.
    expect(r.icc!.incomeAfterCosts.amount).toBe(chf(30_367));
    expect(r.icc!.taxableIncome.amount).toBe(chf(30_300));
  });

  it('at the rate of the guide’s full year, 45,550', () => {
    // 60,000 - 2,000 - 5,850 - 3,200 - 3,400.
    expect(r.icc!.rateIncome.amount).toBe(chf(45_500));
    // Unit tax of 45,500: 130.026 + 440.86 + 16,800 x 4.029 % = 1,247.758; State x 2.85 =
    // 3,556.10, for 30,300 of 45,500: 2,368.13; Porrentruy x 2.05 = 2,557.90: 1,703.39.
    expect(r.icc!.taxes.cantonalIncome.amount).toBe(chf(2_368.15));
    expect(r.icc!.taxes.communalIncome.amount).toBe(chf(1_703.4));
  });

  it('a year from 1 January is a full year', () => {
    const whole = { ...input };
    delete whole.period;
    expect(compute({ ...whole, period: { kind: 'arrival', date: '2026-01-01' } })).toEqual(
      compute(whole),
    );
  });
});

it('pensioners leaving on 30 June: the deduction 670 is the full year’s, in proportion', () => {
  const r = compute({
    taxYear: 2026,
    commune: 'Porrentruy',
    civilStatus: 'married',
    people: [
      { id: 'p1', pensionAvs: amt(11_340), pensionOccupational: amt(5_000) },
      { id: 'p2', pensionAvs: amt(9_000) },
    ],
    household: { healthPremiums: amt(5_500) },
    movable: [{ owner: 'household', value: amt(300_000), income: amt(600) }],
    cantonal: { church: { p1: 'none', p2: 'none' } },
    period: { kind: 'departure', date: '2026-06-30' },
  });
  const amount = (code: string) => r.icc!.items.find((i) => i.code === code)?.amount;
  expect(r.unsupported).toEqual([]);
  // The year is J4 of test/households.test.ts: 3,800; half of it here. The couple's 3,700: half.
  expect(amount('670')).toBe(chf(-1_900));
  expect(amount('680')).toBe(chf(-1_850));
  // Wealth at the end, its tax for the days: 439.60 and 316.20 a year.
  expect(r.icc!.taxes.cantonalWealth.amount).toBe(chf(219.8));
  expect(r.icc!.taxes.communalWealth.amount).toBe(chf(158.1));
});

it('childcare keeps its yearly maximum: the ordinance doesn’t cut it to the days', () => {
  const r = compute({
    taxYear: 2026,
    commune: 'Delémont',
    civilStatus: 'married',
    people: [
      { id: 'p1', employments: [{ gross: amt(40_000) }] },
      { id: 'p2', employments: [{ gross: amt(20_000) }] },
    ],
    children: [{ custody: 'full' }],
    cantonal: {
      workRate: { p1: 100, p2: 100 },
      children: [{ age: 'child', under14: true }],
      childcare: [amt(9_000)],
      church: { p1: 'none', p2: 'none' },
    },
    period: { kind: 'arrival', date: '2026-07-01' },
  });
  const amount = (code: string) => r.icc!.items.find((i) => i.code === code)?.amount;
  expect(amount('555')).toBe(chf(-9_000));
  expect(amount('620')).toBe(chf(-2_850));
});
