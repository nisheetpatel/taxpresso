// A year of arrival from abroad or of departure abroad in Valais (src/part-year.ts): the guide's own
// example (vs-2025-guide-declaration p. 10), then a household worked out by hand from the law.
// Synthetic people only.
import type { HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { incomeTax, rules, vsParamsFor, type ValaisCantonal } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Input = HouseholdInput<ValaisCantonal>;

describe('the guide’s example: arriving on 1 March, a salary of 26,600 (p. 10)', () => {
  // The salary of 26,600 counts for 31,920 (x 12 / 10); the securities' 300 and the bonus of 1,000
  // stay as they are: 27,900 of income, 33,220 for the rate. Nothing to deduct but the 3 %, the
  // least of 2,000 for the year (1,667 for 300 days).
  const r = rules.computeReturn({
    taxYear: 2026,
    commune: 6266,
    civilStatus: 'single',
    people: [{ id: 'p1', employments: [{ gross: amt(27_600), nonPeriodic: amt(1_000) }] }],
    movable: [{ owner: 'p1', income: amt(300) }],
    cantonal: { living: 'alone' },
    period: { kind: 'arrival', date: '2026-03-01' },
  });

  it('its two totals', () => {
    expect(r.unsupported).toEqual([]);
    expect(r.icc!.grossIncome.amount).toBe(chf(27_900));
    // 33,220 - 2,000 = 31,220: the table gives 6,375 for it (30,731 to 32,310): 24,845 for the rate.
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(33_220 - 2_000 - 6_375));
    // Of the period: 27,900 - 1,667 = 26,233, less 6,375 x 300 / 360 = 5,313 (5,312.50).
    expect(r.icc!.taxableIncome.amount).toBe(chf(26_233 - 5_313));
  });
});

const single: Input = {
  taxYear: 2026,
  commune: 6266,
  civilStatus: 'single',
  people: [
    {
      id: 'p1',
      employments: [
        { gross: amt(66_000), socialContributions: amt(4_200), pensionFund: amt(1_800) },
      ],
      commuteMode: { by: 'public_transport' },
      commuteCost: amt(400),
      mealDays: 120,
    },
  ],
  household: { healthPremiums: amt(3_000) },
  movable: [{ owner: 'p1', value: amt(300_000), income: amt(1_000) }],
  period: { kind: 'arrival', date: '2026-05-01' },
};
const whole = { ...single };
delete whole.period;

describe('arriving alone in Sion on 1 May 2026 (240 days)', () => {
  const r = rules.computeReturn(single);
  const x = r.icc!.taxes;

  it('the period’s own amounts, the yearly ones for the days', () => {
    expect(r.unsupported).toEqual([]);
    // 60,000 + 1,000. Travel 400, 120 meals at 15 = 1,800, others 3 % of 60,000 = 1,800; the
    // securities 1 per mille of 300,000 for the days: 200; premiums 3,000, at most 3,800 x 240 / 360
    // = 2,533: 54,267.
    expect(r.icc!.taxableIncome.amount).toBe(chf(54_267));
  });

  it('for the rate, a full year: only what comes regularly converted', () => {
    // 90,000 + 1,000 - (600 + 2,700 + 2,700) - 300 - 3,800 (of 4,500) = 80,900.
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(80_900));
  });

  it('the canton’s tax: the period’s income at the year’s rate', () => {
    // The rate on 80,900 is its tax over its income; 54,200 of taxable income in whole hundreds.
    const year = incomeTax(vsParamsFor(2026).income.canton.value, chf(80_900));
    const rate = year / chf(80_900);
    expect(Math.abs(x.cantonalIncome.amount - chf(54_200) * rate)).toBeLessThanOrEqual(5);
    expect(x.cantonalIncome.amount).toBeGreaterThan(0);
  });

  it('wealth and the personal tax for the days', () => {
    const year = rules.computeReturn(whole).icc!.taxes;
    expect(x.cantonalWealth.amount).toBe(
      Math.round((year.cantonalWealth.amount * 240) / 360 / 5) * 5,
    );
    expect(x.personal.amount).toBe(chf(16));
  });

  it('a year from 1 January is a full year', () => {
    expect(
      rules.computeReturn({ ...whole, period: { kind: 'arrival', date: '2026-01-01' } }),
    ).toEqual(rules.computeReturn(whole));
  });
});

it('a couple with a child leaving on 30 June: the cut and the CHF 300 for half a year', () => {
  const couple: Input = {
    ...single,
    civilStatus: 'married',
    people: [{ id: 'p1', employments: [{ gross: amt(48_000) }] }, { id: 'p2' }],
    children: [{ custody: 'full' }],
    cantonal: { children: [{ band: 'under6', under14: true }] },
    period: { kind: 'departure', date: '2026-06-30' },
  };
  const t = rules.computeReturn(couple).icc!.taxes;
  // 35 % of the tax, at least 340 and at most 2,450 for 180 days, then 150 for the child.
  const cut = Math.min(
    chf(2_450),
    Math.max(chf(340), Math.round((t.cantonalBase.amount * 0.35) / 5) * 5),
  );
  expect(t.cantonalIncome.amount).toBe(t.cantonalBase.amount - cut - chf(150));
});
