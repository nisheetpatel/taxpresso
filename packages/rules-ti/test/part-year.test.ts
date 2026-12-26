// A year of arrival from abroad or of departure abroad in Ticino (src/part-year.ts). The documents
// give the rules but no worked example: the figures are worked out by hand from the law's own
// tariff and amounts. Synthetic people only.
import type { HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { NOTE } from '../src/explain.js';
import { rules, type TicinoCantonal } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Input = HouseholdInput<TicinoCantonal>;

/** Net pay of `net`, with pension fund contributions. */
const job = (net: number) => ({
  gross: amt(net * 1.1),
  socialContributions: amt(net * 0.07),
  pensionFund: amt(net * 0.03),
});

const single: Input = {
  taxYear: 2026,
  commune: 'Lugano',
  civilStatus: 'single',
  people: [
    {
      id: 'p1',
      employments: [job(40_000)],
      commuteMode: { by: 'public_transport' },
      commuteCost: amt(400),
      mealDays: 120,
    },
  ],
  household: { healthPremiums: amt(3_000) },
  movable: [{ owner: 'p1', value: amt(300_000), income: amt(1_000) }],
  cantonal: { workRate: { p1: 100 } },
  period: { kind: 'arrival', date: '2026-05-01' },
};

describe('arriving alone in Lugano on 1 May 2026 (240 days)', () => {
  const r = rules.computeReturn(single);
  const x = r.icc!.taxes;

  it('the period’s own amounts, the yearly ones for the days', () => {
    expect(r.unsupported).toEqual([]);
    // Travel 400, 120 meals at 15, the flat 3,500 x 240 / 360; premiums 3,000 (at most 3,667).
    // 40,000 + 1,000 - (400 + 1,800 + 2,333) - 3,000.
    expect(r.icc!.taxableIncome.amount).toBe(chf(33_467));
  });

  it('for the rate, a full year: only what comes regularly converted', () => {
    // 60,000 + 1,000 - (600 + 2,700 + 3,500) - 4,500.
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(49_700));
  });

  it('the taxes, by hand', () => {
    // LT art. 35 cpv. 1 (2026): 39,900 owes 1,917.25, 52,700 owes 3,245.50. At 49,700:
    // 1,917.25 + 1,328.25 x 9,800 / 12,800 = 2,934.20, 5.904 %. 33,400 x 5.904 % = 1,971.95.
    expect(x.incomeBase.amount).toBe(chf(1_971.95));
    expect(x.cantonalIncome.amount).toBe(chf(1_971.95));
    // Lugano's 80 %: 1,577.56, to 5 centimes.
    expect(x.communalIncome.amount).toBe(chf(1_577.55));
    // The personal tax is owed whole at the end of the year (LT art. 290).
    expect(x.personal.amount).toBe(chf(40));
  });

  it('wealth for the days', () => {
    const whole = { ...single };
    delete whole.period;
    const year = rules.computeReturn(whole).icc!.taxes.wealthBase.amount;
    expect(x.wealthBase.amount).toBe(Math.round((year * 240) / 360 / 5) * 5);
  });

  it('a year from 1 January is a full year', () => {
    const whole = { ...single };
    delete whole.period;
    expect(
      rules.computeReturn({ ...whole, period: { kind: 'arrival', date: '2026-01-01' } }),
    ).toEqual(rules.computeReturn(whole));
  });
});

describe('the flat work costs, in proportion and halved under 6 months', () => {
  const texts = (input: Input) => rules.computeReturn(input).unsupported.map((t) => t.en);
  const august = { kind: 'arrival', date: '2026-08-01' } as const;

  it('no tax for under 6 months: no document combines the two', () => {
    expect(texts({ ...single, period: august })).toEqual([NOTE.halfYear.en]);
    // From 1 July: 6 months.
    expect(texts({ ...single, period: { kind: 'arrival', date: '2026-07-01' } })).toEqual([]);
  });

  it('computed where that rule changes nothing: under half-time, or higher actual costs', () => {
    expect(texts({ ...single, cantonal: { workRate: { p1: 40 } }, period: august })).toEqual([]);
    const people = [{ ...single.people[0]!, otherProfessionalCosts: amt(1_500) }];
    expect(texts({ ...single, people, period: august })).toEqual([]);
  });

  it('refused for a job of fewer months than the period', () => {
    const cantonal = (months: number) => ({ workRate: { p1: 100 }, monthsWorked: { p1: months } });
    expect(texts({ ...single, cantonal: cantonal(7) })).toEqual([NOTE.partYear.en]);
    expect(texts({ ...single, cantonal: cantonal(8) })).toEqual([]);
  });
});

it('a pensioner leaving on 30 June: the exemption is the year’s, in proportion', () => {
  const r = rules.computeReturn({
    taxYear: 2026,
    commune: 'Bellinzona',
    civilStatus: 'single',
    people: [{ id: 'p1', pensionAvs: amt(12_000), pensionOccupational: amt(3_000) }],
    period: { kind: 'departure', date: '2026-06-30' },
  });
  // The year: 30,000, 9,000 above 21,000: 8,000 - 3 x 1,000 = 5,000, half of it for 180 days.
  expect(r.icc!.items.find((i) => i.code === '27')?.amount).toBe(chf(-2_500));
  expect(r.icc!.taxableIncome.amount).toBe(chf(12_500));
  expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(25_000));
});
