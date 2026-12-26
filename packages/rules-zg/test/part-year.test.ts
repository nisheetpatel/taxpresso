// A year of arrival from abroad or of departure abroad in Zug (src/part-year.ts). The canton's
// documents give no worked example: the figures are worked out by hand from the law (StG § 33, 46
// and 48), the canton's amounts (zg-2026-deductions-sozialabzuege) and its tariff sheets
// (zg-2026-tariff-grundtarif, -mehrpersonentarif). Synthetic people only.
import type { HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, type ZugCantonal } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
const compute = (input: HouseholdInput<ZugCantonal>) => rules.computeReturn(input);

/** One person alone in Zug, arriving from abroad on 1 July: 180 of 360 days. */
const alone: HouseholdInput<ZugCantonal> = {
  taxYear: 2026,
  commune: 'Zug',
  civilStatus: 'single',
  people: [
    {
      id: 'p1',
      employments: [{ gross: amt(60_000) }],
      hasPensionFund: true,
      commuteMode: { by: 'public_transport' },
      commuteCost: amt(600),
    },
  ],
  household: { healthPremiums: amt(1_800) },
  movable: [{ owner: 'p1', value: amt(500_000), income: amt(2_000) }],
  cantonal: { rent: amt(15_000), church: { p1: 'none' }, citizenOf: { p1: null } },
  period: { kind: 'arrival', date: '2026-07-01' },
};

describe('arriving alone on 1 July', () => {
  const r = compute(alone);

  it('income at the rate of a full year’s', () => {
    expect(r.unsupported).toEqual([]);
    // The period: 62,000 - 600 - 3 % (1,800) - 1,800 - 12,000 / 2 - 30 % of the rent (4,500, under
    // 10,800 / 2) = 47,300.
    expect(r.icc!.taxableIncome.amount).toBe(chf(47_300));
    // The year: 122,000 - 1,200 - 3,600 - 3,600 - 12,000 - 9,000 = 92,600.
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(92_600));
    // Grundtarif: 3,506.50 at 74,700 + 17,900 x 8 % = 4,938.50, 5.3332 % of 92,600.
    // 47,300 x 5.3332 % = 2,522.60.
    expect(r.icc!.taxes.simpleIncome.how.en).toContain('5.3332 %');
    expect(r.icc!.taxes.simpleIncome.amount).toBe(chf(2_522.6));
  });

  it('wealth on 31 December, its tax for the days, then the multipliers', () => {
    // 500,000 - 204,000 = 296,000: 107.95 + 42,000 x 0.085 % = 143.65 a year, 71.83 for half.
    expect(r.icc!.taxes.simpleWealth.amount).toBe(chf(71.83));
    // 2,594.43 x 78 % = 2,023.66 and x 52 % = 1,349.10, to 5 centimes.
    expect(r.icc!.taxes.cantonal.amount).toBe(chf(2_023.65));
    expect(r.icc!.taxes.communal.amount).toBe(chf(1_349.1));
  });

  it('a year from 1 January is a full year', () => {
    const whole = { ...alone };
    delete whole.period;
    expect(compute({ ...whole, period: { kind: 'arrival', date: '2026-01-01' } })).toEqual(
      compute(whole),
    );
  });
});

it('a family leaving on 30 June: the deductions in proportion, own care too (§ 33 Abs. 4)', () => {
  const r = compute({
    taxYear: 2026,
    commune: 'Baar',
    civilStatus: 'married',
    children: [{ custody: 'full', livesWithYou: true, under14: true }],
    people: [
      {
        id: 'p1',
        employments: [{ gross: amt(45_000) }],
        hasPensionFund: true,
        commuteMode: { by: 'bike' },
      },
      { id: 'p2', employments: [{ gross: amt(12_000) }], commuteMode: { by: 'walk' } },
    ],
    household: { healthPremiums: amt(6_000) },
    cantonal: {
      children: [{ under15: true, minor: true }],
      childcare: [amt(4_000)],
      church: { p1: 'none', p2: 'none' },
      citizenOf: { p1: null, p2: null },
    },
    period: { kind: 'departure', date: '2026-06-30' },
  });
  expect(r.unsupported).toEqual([]);
  const amount = (code: string, person: string) =>
    r.icc!.items.find((i) => i.code === code && i.person === person)?.amount;
  // The bike 700 / 2 and 3 % of 45,000; for the other, at least 2,000 / 2.
  expect(amount('201', 'p1')).toBe(chf(-1_700));
  expect(amount('202', 'p2')).toBe(chf(-1_000));
  // At most (9,200 + 1,600) / 2.
  expect(amount('230', 'household')).toBe(chf(-5_400));
  expect(amount('260', 'household')).toBe(chf(-2_300));
  expect(amount('400', 'household')).toBe(chf(-12_000));
  expect(amount('403', 'household')).toBe(chf(-6_300));
  // Own care 12,200 / 2, above the 4,000 paid (8,000 in a year, below 12,200).
  expect(amount('404', 'household')).toBe(chf(-6_100));
  // 57,000 - 10,400 - 24,400 = 22,200; the year 114,000 - 20,800 - 48,800 = 44,400.
  expect(r.icc!.taxableIncome.amount).toBe(chf(22_200));
  expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(44_400));
  // Mehrpersonentarif: 1,151 at 42,200 + 2,200 x 4 % = 1,239, 2.7905 % of 44,400; x 22,200.
  expect(r.icc!.taxes.simpleIncome.amount).toBe(chf(619.49));
});

describe('the pensioners’ deduction (406): the full year’s, for the days', () => {
  const pension = (francs: number) => {
    const r = compute({
      ...alone,
      people: [{ id: 'p1', pensionAvs: amt(12_000), pensionOccupational: amt(francs - 12_000) }],
      movable: [{ owner: 'p1', value: amt(300_000), income: amt(500) }],
    });
    expect(r.unsupported).toEqual([]);
    return r.icc!.items.find((i) => i.code === '406')?.amount;
  };

  it('6,000 / 2 when the net income of the year is at most 60,000', () => {
    expect(pension(25_000)).toBe(chf(-3_000));
  });

  it('none when only the net income of the period is', () => {
    expect(pension(40_000)).toBeUndefined();
  });
});

describe('no tax where the documents don’t settle it', () => {
  const refused = (people: HouseholdInput['people']) => {
    const r = compute({ ...alone, people });
    expect(r).toMatchObject({ icc: null, ifd: null, total: null });
    expect(r.unsupported).toHaveLength(1);
    return r.unsupported[0]!.en;
  };
  const drive = (days: number): HouseholdInput['people'] => [
    {
      ...alone.people[0]!,
      commuteMode: { by: 'car', transitUsable: false, kmOneWay: 10, days },
    },
  ];

  it('driving to work on more than 220 days a year, for the days of the period (2026)', () => {
    expect(refused(drive(111))).toMatch(/more than 110 days in your time here/);
    expect(compute({ ...alone, people: drive(110) }).total).not.toBeNull();
  });

  it('benefits replacing a salary', () => {
    expect(refused([{ id: 'p1', unemploymentBenefits: amt(20_000) }])).toMatch(/benefits/i);
  });
});
