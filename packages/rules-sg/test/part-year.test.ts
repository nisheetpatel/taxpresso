// A year of arrival from abroad or of departure abroad in St. Gallen (src/part-year.ts): the worked
// examples of Merkblatt 8 (sg-2026-guide-merkblatt-unterjaehrig) and of the Steuerbuch
// (sg-na-tariff-bemessung-unterjaehrig-stb-66-2, "StB"), line by line. Synthetic people only.
import type { HouseholdInput } from '@taxpresso/rules-ch';
import { describe, expect, it } from 'vitest';
import { rules, sgParamsFor, sgPeriodParams, type StGallenCantonal } from '../src/index.js';

const chf = (francs: number) => Math.round(francs * 100);
const amt = (francs: number) => ({ value: chf(francs) });
type Input = HouseholdInput<StGallenCantonal>;
/** A line of the period and the same line of the year, in francs. */
const both = (input: Input, code: string) => {
  const r = rules.computeReturn(input);
  expect(r.unsupported).toEqual([]);
  const line = r.icc!.items.find((i) => i.code === code);
  return line ? line.amount / 100 : null;
};

describe('Merkblatt 8, a couple leaving on 30 June 2026 (180 days)', () => {
  // Salaries that give the example's taxable incomes: 37,200 less the flat work costs 2,400 / 2 is
  // 36,000; 74,400 less 2,400 is 72,000. Wealth 200,000 after the couple's 2 x 75,000.
  const input: Input = {
    taxYear: 2026,
    commune: 'St. Gallen',
    civilStatus: 'married',
    people: [{ id: 'p1', employments: [{ gross: amt(37_200) }] }, { id: 'p2' }],
    movable: [{ owner: 'p1', value: amt(350_000), income: amt(0) }],
    period: { kind: 'departure', date: '2026-06-30' },
  };

  it('the income tax (p. 3, 8.): 36,000 at the rate of 72,000, 3.9556 %, is 1,424.00', () => {
    const r = rules.computeReturn(input);
    expect(r.partYear!.days).toBe(180);
    expect(r.icc!.taxableIncome.amount).toBe(chf(36_000));
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(72_000));
    const simple = r.icc!.taxes.simpleIncome;
    expect(simple.amount).toBe(chf(1_424));
    expect(simple.how.en).toContain('3.9556 %');
    // Times its assumed 270 %: 3,844.80.
    expect((simple.amount * 270) / 100).toBe(chf(3_844.8));
    // St. Gallen: canton 105 %, commune 138 % (2026).
    expect(r.icc!.taxes.cantonalIncome.amount).toBe(chf(1_495.2));
    expect(r.icc!.taxes.communalIncome.amount).toBe(chf(1_965.1));
  });

  it('the wealth tax (p. 4, 10.): 200,000 at 1.7 per mille, 340, for 180 days: 170', () => {
    const r = rules.computeReturn(input);
    expect(r.icc!.wealth.taxableWealth.amount).toBe(chf(200_000));
    expect(r.icc!.taxes.simpleWealth.amount).toBe(chf(170));
  });

  it('the child deduction (p. 3, 7.): 10,800 a year, 5,400 for 180 days', () => {
    const family: Input = {
      ...input,
      children: [{ custody: 'full', livesWithYou: true }],
      cantonal: { children: [{ stage: 'school', minor: true }] },
    };
    expect(both(family, '254')).toBe(-5_400);
  });
});

describe('StB 66 Nr. 2, p. 3: leaving on 30 September', () => {
  // Net pay 9 x 7,000 and a bonus of 8,000; meals at the maximum; flat work costs at the maximum.
  const input: Input = {
    taxYear: 2026,
    commune: 'St. Gallen',
    civilStatus: 'single',
    people: [
      {
        id: 'p1',
        employments: [{ gross: amt(71_000), nonPeriodic: amt(8_000) }],
        mealDays: 200,
        trainingCosts: amt(2_300),
      },
    ],
    period: { kind: 'departure', date: '2026-09-30' },
  };

  it('taxable 71,000 less 2,400, 1,800 and 2,300; for the rate 92,000 less 3,200, 2,400 and 2,300', () => {
    expect(both(input, '408')).toBe(-2_400);
    expect(both(input, '416')).toBe(-1_800);
    expect(both(input, '223')).toBe(-2_300);
    const r = rules.computeReturn(input);
    expect(r.icc!.taxableIncome.amount).toBe(chf(71_000 - 2_400 - 1_800 - 2_300));
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(84_000 + 8_000 - 3_200 - 2_400 - 2_300));
    // By hand, sg-2026-tariff: 84,100 pays 5,557.60 (6.6083 %); 64,500 x 5,557.60 / 84,100 = 4,262.35.
    expect(r.icc!.taxes.simpleIncome.amount).toBe(chf(4_262.35));
  });
});

describe('StB 66 Nr. 2, p. 3 and 4: arriving on 1 May, working from 1 October', () => {
  const input = (kids: number): Input => ({
    taxYear: 2026,
    commune: 'St. Gallen',
    civilStatus: 'single',
    children: Array.from({ length: kids }, () => ({ custody: 'full', livesWithYou: true })),
    people: [
      {
        id: 'p1',
        employments: [{ gross: amt(35_000), nonPeriodic: amt(8_000) }],
        trainingCosts: amt(2_300),
      },
    ],
    movable: [{ owner: 'p1', value: amt(100_000), income: amt(2_160) }],
    household: { debtInterest: amt(2_000), donations: amt(1_250) },
    ...(kids ? { cantonal: { children: [{ stage: 'school' as const, minor: true }] } } : {}),
    period: { kind: 'arrival', date: '2026-05-01' },
  });

  it('converts by the 8 months of tax liability, not the 3 of work', () => {
    const r = rules.computeReturn(input(0));
    // 27,000 + 8,000 + 2,160; flat 2,400 x 8 / 12 = 1,600; training 2,300; debt interest 2,000;
    // gifts 1,250 in both. For the rate 40,500 + 8,000 + 2,160 less 2,400, 2,300, 3,000 and 1,250.
    expect(both(input(0), '416')).toBe(-1_600);
    expect(r.icc!.netIncome.amount).toBe(chf(37_160 - 1_600 - 2_300 - 2_000 - 1_250));
    expect(r.partYear!.icc!.rateTotal.amount).toBe(chf(50_660 - 2_400 - 2_300 - 3_000 - 1_250));
  });

  it('the child and the insurance maximum: two thirds of a year’s, to the franc', () => {
    expect(both(input(1), '254')).toBe(-7_200);
    // Its own amounts of 2009: 6,800 gave 4,533 (the child), 5,400 gave 3,600 (the premiums).
    const P = sgParamsFor(2026);
    const { child, insurance } = P.amounts;
    const cut = sgPeriodParams(
      {
        ...P,
        amounts: {
          ...P.amounts,
          child: { ...child, value: { ...child.value, educationMax: chf(6_800) } },
          insurance: { ...insurance, value: { ...insurance.value, other: chf(5_400) } },
        },
      },
      { kind: 'arrival', days: 240, from: '2026-05-01', to: '2026-12-31' },
    ).amounts;
    expect(cut.child.value.educationMax).toBe(chf(4_533));
    expect(cut.insurance.value.other).toBe(chf(3_600));
  });

  it('counts benefits replacing a salary as regular income (p. 2)', () => {
    const base = input(0);
    const r = rules.computeReturn({
      ...base,
      people: [{ ...base.people[0]!, unemploymentBenefits: amt(4_000) }],
    });
    expect(r.unsupported).toEqual([]);
    expect(r.partYear!.icc!.rateTotal.amount).toBe(
      chf(50_660 + 6_000 - 2_400 - 2_300 - 3_000 - 1_250),
    );
  });
});

describe('a year from 1 January', () => {
  it('is a full year', () => {
    const whole: Input = {
      taxYear: 2026,
      commune: 'Wil',
      civilStatus: 'single',
      people: [{ id: 'p1', employments: [{ gross: amt(80_000) }] }],
    };
    expect(
      rules.computeReturn({ ...whole, period: { kind: 'arrival', date: '2026-01-01' } }),
    ).toEqual(rules.computeReturn(whole));
  });
});
