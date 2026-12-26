// A year of arrival from abroad or of departure abroad in Basel-Landschaft (src/part-year.ts): the
// worked example of the canton's manual (bl-na-steuerbuch p. 275, without its home and support
// deduction, which Taxpresso doesn't cover), then taxes worked out by hand from the official tariff.
// Synthetic people only.
import type { HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type BaselLandCantonal } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Input = HouseholdInput<BaselLandCantonal>;
const compute = (input: Input) => rules.computeReturn(input);
const none = { church: { p1: 'none' } } as const;

describe('Steuerbuch p. 275, example 1: arriving alone on 1 May', () => {
  const input: Input = {
    taxYear: 2026,
    commune: 'Liestal',
    civilStatus: 'single',
    people: [
      {
        id: 'p1',
        employments: [{ gross: amt(40_000) }],
        commuteMode: { by: 'public_transport' },
        commuteCost: amt(1_000),
      },
    ],
    movable: [{ owner: 'p1', value: amt(390_000), income: amt(2_000) }],
    cantonal: none,
    period: { kind: 'arrival', date: '2026-05-01' },
  };
  const r = compute(input);
  const amount = (code: string) => r.icc!.items.find((i) => i.code === code)?.amount;

  it('its lines: travel 1,000, the flat 500 whole, insurance 1,333', () => {
    expect(r.unsupported).toEqual([]);
    expect(amount('100')).toBe(chf(40_000));
    expect(amount('300')).toBe(chf(2_000));
    expect(amount('500')).toBe(chf(-1_000));
    expect(amount('520')).toBe(chf(-500));
    expect(amount('625')).toBe(chf(-1_333));
    expect(r.icc!.taxableIncome.amount).toBe(chf(42_000 - 1_000 - 500 - 1_333));
  });

  it('for the rate: 60,000 and 2,000, less 1,500, the same 500 and 2,000', () => {
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(62_000 - 1_500 - 500 - 2_000));
  });

  it('wealth: 90,000 are free; 300,000 for 240 days', () => {
    // 150,000 at 1.1 and 150,000 at 2.9 per mille: 600 a year, 400 for 240 days (StG § 51, § 91).
    expect(r.icc!.taxes.cantonalWealth.amount).toBe(chf(400));
  });

  it('a year from 1 January is a full year', () => {
    const whole = { ...input };
    delete whole.period;
    expect(compute({ ...whole, period: { kind: 'arrival', date: '2026-01-01' } })).toEqual(
      compute(whole),
    );
  });
});

it('the official rate of a full year’s 60,000 on the income of six months', () => {
  const r = compute({
    taxYear: 2026,
    commune: 'Liestal',
    civilStatus: 'single',
    people: [{ id: 'p1', employments: [{ gross: amt(31_250) }] }],
    cantonal: none,
    period: { kind: 'arrival', date: '2026-07-01' },
  });
  // 31,250 - 500 - 1,000; for the rate 62,500 - 500 - 2,000.
  expect(r.icc!.taxableIncome.amount).toBe(chf(29_750));
  expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(60_000));
  // bl-2026-tariff-staatssteuer p. 1: 60,000 pays 4,910.35; 29,750 / 60,000 of it: 2,434.72, to 5
  // centimes 2,434.70; Liestal 65 %: 1,582.56, 1,582.55.
  expect(r.icc!.taxes.cantonalIncome.amount).toBe(chf(2_434.7));
  expect(r.icc!.taxes.communalIncome.amount).toBe(chf(1_582.55));
});

it('Vollsplitting and the child reduction, off the tax, for the days', () => {
  const r = compute({
    taxYear: 2026,
    commune: 'Allschwil',
    civilStatus: 'married',
    children: [{ custody: 'full', livesWithYou: true, under14: true }],
    people: [
      { id: 'p1', employments: [{ gross: amt(28_225) }], commuteMode: { by: 'bike' } },
      { id: 'p2', employments: [{ gross: amt(10_000) }] },
    ],
    cantonal: { church: { p1: 'none', p2: 'none' } },
    period: { kind: 'departure', date: '2026-06-30' },
  });
  // The bike's flat 700, insurance 4,000 + 450, both earn 1,000: halved; 500 each of work costs whole.
  // 38,225 - 350 - 1,000 - 2,225 - 500; the year 76,450 - 700 - 1,000 - 4,450 - 1,000.
  expect(r.icc!.taxableIncome.amount).toBe(chf(34_150));
  expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(69_300));
  expect(r.icc!.taxes.childReduction.amount).toBe(chf(-375));
  // Never said for part of a year: the federal bike amount is reduced too.
  expect(r.unverifiedRules.some((t) => t.en.includes('counted in full'))).toBe(false);
});

it('a pensioner: the deduction is the year’s, in proportion', () => {
  const r = compute({
    taxYear: 2026,
    commune: 'Allschwil',
    civilStatus: 'single',
    people: [{ id: 'p1', pensionAvs: amt(12_000), pensionOccupational: amt(3_000) }],
    cantonal: { ...none, pensionKind: { p1: 'ahv' } },
    period: { kind: 'departure', date: '2026-06-30' },
  });
  // The year: 40 % of 30,000 (under 32,760, StG § 33 Abs. 1 lit. c): 12,000.
  expect(r.icc!.items.find((i) => i.code === '770')?.amount).toBe(chf(-6_000));
});
