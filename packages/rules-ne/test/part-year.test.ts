// A year of arrival from abroad or of departure abroad in Neuchâtel (src/part-year.ts), against the
// canton's guide for departures and deaths (ne-2026-guide-depart-deces-pp p. 5 and 6) and its
// printed table (ne-2025-tariff-revenu-pp). Synthetic people only.
import type { HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type NeuchatelCantonal } from '../src/index.js';

const NEUCHATEL = 6458;
const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
const compute = (input: HouseholdInput<NeuchatelCantonal>) => rules.computeReturn(input);

describe('arriving alone on 1 July (180 of 360 days)', () => {
  const input: HouseholdInput<NeuchatelCantonal> = {
    taxYear: 2026,
    commune: NEUCHATEL,
    civilStatus: 'single',
    people: [
      {
        id: 'p1',
        employments: [{ gross: amt(40_000) }],
        commuteMode: { by: 'public_transport' },
        commuteCost: amt(400),
      },
    ],
    household: { savingsInterest: amt(1_000) },
    movable: [{ owner: 'p1', value: amt(250_000), income: amt(1_000) }],
    period: { kind: 'arrival', date: '2026-07-01' },
  };
  const r = compute(input);
  const amount = (code: string) => r.icc!.items.find((i) => i.code === code)?.amount;

  it('income at the rate of a full year’s', () => {
    expect(r.unsupported).toEqual([]);
    // 3 % of 40,000 is 1,200: the minimum, 2,000, stays whole, as in the guide's example.
    expect(amount('6.4-autres')).toBe(chf(-2_000));
    // The period: 41,000 - 400 - 2,000 - 1,000 (the interest, 6.8) = 37,600.
    expect(r.icc!.taxableIncome.amount).toBe(chf(37_600));
    // The year: 80,000 + 1,000 - 800 - 2,400 - 1,000 = 76,800, which the table taxes 7,615.10,
    // 9.9155 %.
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(76_800));
    // 37,600 at 9.9155 % = 3,728.23, to 5 centimes 3,728.25; x 124 % = 4,623.03; x 65 % = 2,423.36.
    expect(r.icc!.taxes.incomeBase.amount).toBe(chf(3_728.25));
    expect(r.icc!.taxes.cantonalIncome.amount).toBe(chf(4_623.05));
    expect(r.icc!.taxes.communalIncome.amount).toBe(chf(2_423.35));
  });

  it('wealth on 31 December, its tax for the days', () => {
    // The table at 250,000: 650.00 a year, half of it here.
    expect(r.icc!.taxes.wealthBase.amount).toBe(chf(325));
  });

  it('a year from 1 January is a full year', () => {
    const whole = { ...input };
    delete whole.period;
    expect(compute({ ...whole, period: { kind: 'arrival', date: '2026-01-01' } })).toEqual(
      compute(whole),
    );
  });

  it('says what stays whole, and nothing of a departure', () => {
    const said = r.assumptions.map((a) => a.en).join(' ');
    expect(said).toMatch(/two limits stay a full year’s/);
    expect(said).not.toMatch(/paper return/);
  });
});

describe('a family leaving on 30 June: the guide’s children (p. 5)', () => {
  const r = compute({
    taxYear: 2026,
    commune: NEUCHATEL,
    civilStatus: 'married',
    children: Array.from({ length: 3 }, () => ({ custody: 'full' as const, livesWithYou: true })),
    people: [{ id: 'p1', employments: [{ gross: amt(24_500) }] }, { id: 'p2' }],
    cantonal: { children: [{ band: 'under4' }, { band: 'under4' }, { band: 'under14' }] },
    period: { kind: 'departure', date: '2026-06-30' },
  });
  const amount = (code: string) => r.icc!.items.find((i) => i.code === code)?.amount;

  it('two of 6,200 and one of 6,700 a year: 9,550 for the six months', () => {
    expect(r.unsupported).toEqual([]);
    expect(amount('7.2')).toBe(chf(-9_550));
  });

  it('the modest income of the year decides its deduction, half of it here (p. 6)', () => {
    // The year: 49,000 - 2,000 = 47,000, under 48,000: 3,800 in full, 1,900 here.
    expect(amount('7.1')).toBe(chf(-1_900));
    // The period: 24,500 - 2,000 - 1,900 - 9,550 = 11,050, in whole hundreds 11,000. The year:
    // 47,000 - 3,800 - 19,100 = 24,100.
    expect(r.icc!.taxableIncome.amount).toBe(chf(11_000));
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(24_100));
  });

  it('says the return is on paper only, and whose age counts', () => {
    const said = r.assumptions.map((a) => a.en).join(' ');
    expect(said).toMatch(/can’t be made in Clic&Tax/);
    expect(said).toMatch(/age on the day you leave/);
  });
});

it('benefits replacing a salary: no document says they are converted, so no tax', () => {
  const r = compute({
    taxYear: 2026,
    commune: NEUCHATEL,
    civilStatus: 'single',
    people: [{ id: 'p1', unemploymentBenefits: amt(20_000) }],
    period: { kind: 'arrival', date: '2026-07-01' },
  });
  expect(r.total).toBeNull();
  expect(r.unsupported.length).toBe(1);
});

it('the guide’s worked example (p. 6), to the centime', () => {
  // Divorced, in the town of Neuchâtel, leaving on 30 June: net salary 24,000, a home that leaves
  // 3,500 - 500 - 700 = 2,300 in the period (an owned home in part of a year isn't computed, so it is
  // counted here with the salary: the same figures in both columns), interest 200 from a bond,
  // alimony 3,000, health insurance 1,320, net wealth 140,000.
  const r = compute({
    taxYear: 2026,
    commune: NEUCHATEL,
    civilStatus: 'single',
    people: [{ id: 'p1', employments: [{ gross: amt(28_300), pensionFund: amt(2_000) }] }],
    household: { alimonyPaid: amt(3_000), healthPremiums: amt(1_320) },
    movable: [{ owner: 'p1', value: amt(140_000), income: amt(200) }],
    period: { kind: 'departure', date: '2026-06-30' },
  });
  expect(r.unsupported).toEqual([]);
  const amount = (code: string) => r.icc!.items.find((i) => i.code === code)?.amount;
  expect(amount('6.8')).toBe(chf(-1_320));
  expect(amount('7.1')).toBe(chf(-250));
  expect(r.icc!.taxableIncome.amount).toBe(chf(19_900));
  expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(41_800));
  const x = r.icc!.taxes;
  expect(x.cantonalIncome.amount + x.communalIncome.amount).toBe(chf(2_817.3));
  expect(x.cantonalWealth.amount + x.communalWealth.amount).toBe(chf(255.15));
});
